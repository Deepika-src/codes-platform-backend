import 'dotenv/config';

import { PrismaService } from '../src/prisma/prisma.service.js';

const categories = [
  {
    name: 'Development',
    description: 'Programming and software development courses',
  },
  {
    name: 'Design',
    description: 'UI/UX and visual design courses',
  },
  {
    name: 'Marketing',
    description: 'Digital marketing and growth courses',
  },
] as const;

const courses = [
  {
    title: 'Flutter Mobile App Development',
    description:
      'Build polished cross-platform mobile apps with Flutter and Dart.',
    price: 2499,
    thumbnail:
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
    category: 'Development',
  },
  {
    title: 'MERN Stack Complete Course',
    description:
      'Create full-stack applications with MongoDB, Express, React, and Node.js.',
    price: 2999,
    thumbnail:
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80',
    category: 'Development',
  },
  {
    title: 'Python for Beginners',
    description:
      'Learn Python fundamentals through practical, hands-on exercises.',
    price: 1999,
    thumbnail:
      'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?auto=format&fit=crop&w=1200&q=80',
    category: 'Development',
  },
  {
    title: 'UI/UX Design Essentials',
    description:
      'Design useful, accessible interfaces with a repeatable product design process.',
    price: 1799,
    thumbnail:
      'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=1200&q=80',
    category: 'Design',
  },
  {
    title: 'Digital Marketing Foundations',
    description:
      'Plan campaigns across search, social, content, and email channels.',
    price: 1599,
    thumbnail:
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
    category: 'Marketing',
  },
] as const;

async function seedCourses() {
  const prisma = new PrismaService();

  try {
    await prisma.$connect();

    const categoryIds = new Map<string, string>();

    for (const category of categories) {
      const saved = await prisma.category.upsert({
        where: { name: category.name },
        update: { description: category.description },
        create: category,
      });
      categoryIds.set(category.name, saved.id);
    }

    let created = 0;
    let updated = 0;

    for (const course of courses) {
      const categoryId = categoryIds.get(course.category);
      if (!categoryId) {
        throw new Error(`Missing category for course: ${course.title}`);
      }

      const existing = await prisma.course.findFirst({
        where: {
          title: course.title,
          categoryId,
        },
        select: { id: true },
      });

      const data = {
        title: course.title,
        description: course.description,
        price: course.price,
        thumbnail: course.thumbnail,
        isPublished: true,
        categoryId,
      };

      if (existing) {
        await prisma.course.update({
          where: { id: existing.id },
          data,
        });
        updated += 1;
      } else {
        await prisma.course.create({ data });
        created += 1;
      }
    }

    console.log(
      `Course seed complete: ${created} created, ${updated} updated.`,
    );
  } catch (error) {
    console.error('Course seed failed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

seedCourses();
