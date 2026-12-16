import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    UseGuards,
    ParseUUIDPipe,
    UseInterceptors,
    UploadedFile,
    ParseFilePipe,
    FileTypeValidator,
    MaxFileSizeValidator,
    Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { CoursesService } from './courses.service.js';
import { CourseThumbnailStorageService } from './course-thumbnail-storage.service.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CourseListQueryDto } from './dto/course-list-query.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles, UserRole } from '../auth/decorators/roles.decorator.js';

@Controller('courses')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CoursesController {
    constructor(
        private readonly coursesService: CoursesService,
        private readonly thumbnailStorage: CourseThumbnailStorageService,
    ) { }

    // Create course - Admin only
    @Post()
    @Roles(UserRole.ADMIN)
    create(@Body() dto: CreateCourseDto) {
        return this.coursesService.create(dto);
    }

    @Post('thumbnail')
    @Roles(UserRole.ADMIN)
    @UseInterceptors(
        FileInterceptor('thumbnail', {
            storage: memoryStorage(),
            limits: { fileSize: 5 * 1024 * 1024 },
        }),
    )
    async uploadThumbnail(
        @UploadedFile(
            new ParseFilePipe({
                validators: [
                    new FileTypeValidator({
                        fileType: /^image\/(jpeg|png|webp)$/,
                    }),
                    new MaxFileSizeValidator({
                        maxSize: 5 * 1024 * 1024,
                    }),
                ],
            }),
        )
        file: Express.Multer.File,
    ) {
        const url = await this.thumbnailStorage.upload(file.buffer);
        return { url };
    }

    // Get all courses - Authenticated users
    @Get()
    findAll(@Query() query: CourseListQueryDto) {
        return this.coursesService.findAll(query);
    }

    @Get('options')
    @Roles(UserRole.ADMIN)
    findOptions() {
        return this.coursesService.findOptions();
    }

    // Get course by ID - Authenticated users
    @Get(':id')
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.coursesService.findOne(id);
    }

    // Update course - Admin only
    @Patch(':id')
    @Roles(UserRole.ADMIN)
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateCourseDto,
    ) {
        return this.coursesService.update(id, dto);
    }

    // Delete course - Admin only
    @Delete(':id')
    @Roles(UserRole.ADMIN)
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.coursesService.remove(id);
    }

}