import crypto from 'node:crypto';
import readline from 'node:readline';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question('Enter the initial Owner password (minimum 12 characters): ', (password) => {
  rl.close();
  if (password.length < 12) {
    console.error('Password must be at least 12 characters.');
    process.exitCode = 1;
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 210000, 32, 'sha256').toString('hex');
  process.stdout.write(`LEKHVEDA_OWNER_PASSWORD_HASH=pbkdf2$210000$${salt}$${hash}\n`);
});
