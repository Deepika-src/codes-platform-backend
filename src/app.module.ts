
import { Module } from '@nestjs/common';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

import { AuthModule } from './auth/auth.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { UsersModule } from './users/users.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { CoursesModule } from './courses/courses.module.js';
import { LessonsModule } from './lessons/lessons.module.js';
import { EnrollmentsModule } from './enrollments/enrollments.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { CourseCompletionsModule } from './course-completions/course-completions.module.js';
import { CourseCertificatesModule } from './course-certificates/course-certificates.module.js';
import { CourseResourcesModule } from './course-resources/course-resources.module.js';
import { QuizzesModule } from './quizzes/quizzes.module.js';
import { CourseReviewsModule } from './course-reviews/course-reviews.module.js';
import { getObserveModule } from './observe.js';

@Module({
  imports: [
    ...getObserveModule(),
    AuthModule,
    PrismaModule,
    UsersModule,
    CategoriesModule,
    CoursesModule,
    LessonsModule,
    EnrollmentsModule,
    PaymentsModule,
    OrdersModule,
    CourseCompletionsModule,
    CourseCertificatesModule,
    CourseResourcesModule,
    QuizzesModule,
    CourseReviewsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
