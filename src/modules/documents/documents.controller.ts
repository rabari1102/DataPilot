import { Controller, Post, Get, Param, UseGuards, UseInterceptors, UploadedFile, Body, Logger, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { DocumentsService } from './documents.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Documents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('documents')
export class DocumentsController {
  private readonly logger = new Logger(DocumentsController.name);

  constructor(private readonly docsService: DocumentsService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload document for AI extraction' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 50 * 1024 * 1024 } }))
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Body('projectId') projectId: string,
    @Body('schemaId') schemaId?: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/tiff'];
    if (!allowed.includes(file.mimetype)) throw new BadRequestException(`Unsupported file type: ${file.mimetype}`);
    this.logger.log(`Upload: ${file.originalname} (${(file.size / 1024).toFixed(0)} KB) → project ${projectId}`);
    return this.docsService.uploadAndQueue(file.buffer, file.originalname, file.mimetype, file.size, projectId, schemaId);
  }

  @Get()
  @ApiOperation({ summary: 'List documents with processing status' })
  list() { return this.docsService.list(); }

  @Get(':id')
  @ApiOperation({ summary: 'Get document details with extracted fields' })
  getById(@Param('id') id: string) { return this.docsService.getById(id); }

  @Get(':id/fields')
  @ApiOperation({ summary: 'Get extracted fields with confidence scores' })
  getFields(@Param('id') id: string) { return this.docsService.getFields(id); }
}