
import 'dotenv/config';

import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { PrismaService } from '../src/prisma/prisma.service.js';
import * as bcrypt from 'bcrypt';

// Read password without displaying its characters
async function askHiddenPassword(): Promise<string> {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Please run this script in a terminal that supports hidden password input.');
  }

  stdout.write('Admin password: ');

  return new Promise((resolve, reject) => {
    let password = '';

    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
      stdout.write('\n');
    };

    const onData = (key: Buffer) => {
      const value = key.toString();

      // Ctrl + C cancels password input
      if (value === '\u0003') {
        cleanup();
        reject(new Error('Password input cancelled.'));
        return;
      }

      // Enter submits the password
      if (value === '\r' || value === '\n') {
        cleanup();
        resolve(password);
        return;
      }

      // Backspace removes the last character
      if (value === '\u007f' || value === '\b') {
        password = password.slice(0, -1);
        return;
      }

      // Ignore control characters
      if (!/[\x00-\x1f\x7f]/.test(value)) {
        password += value;
      }
    };

    stdin.resume();
    stdin.setRawMode(true);
    stdin.on('data', onData);
  });
}

async function createAdmin() {
  const prisma = new PrismaService();

  const rl = createInterface({
    input: stdin,
    output: stdout,
  });

  try {
    await prisma.$connect();

    const name = (await rl.question('Admin name: ')).trim();

    const email = (await rl.question('Admin email: '))
      .trim()
      .toLowerCase();

    rl.close();

    const password = await askHiddenPassword();

    if (!name || !email || !password) {
      throw new Error('All fields are required');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Please enter a valid email address');
    }

    if (password.length < 12) {
      throw new Error('Password must be at least 12 characters');
    }

    // Check whether this email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new Error(
        'This email is already registered. Existing account was not changed.',
      );
    }

    // Hash the password before saving it
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create the Admin account
    const admin = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: 'ADMIN',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    console.log('\nAdmin account created successfully!');
    console.log(admin);
  } catch (error) {
    console.error('\nAdmin creation failed:', error);
    process.exitCode = 1;
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

createAdmin();
