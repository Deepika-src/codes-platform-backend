
import {
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Query,
} from '@nestjs/common';

import { CoursesService } from './courses.service.js';
import { CourseListQueryDto } from './dto/course-list-query.dto.js';

@Controller('courses')
export class PublicCoursesController {
    constructor(
        private readonly coursesService: CoursesService,
    ) {}

    @Get('published')
    findPublished(@Query() query: CourseListQueryDto) {
        return this.coursesService.findPublished(query);
    }

    @Get('published/categories')
    findPublishedCategories() {
        return this.coursesService.findPublishedCategories();
    }

    @Get('published/:id')
    findPublishedOne(
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        return this.coursesService.findPublishedOne(id);
    }
}
