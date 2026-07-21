import { NestFactory } from '@nestjs/core';
import { AppModule } from './src/app.module';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import * as v8 from 'v8';
import * as fs from 'fs';

async function bootstrap() {
  console.log('Bootstrapping API for Memory Leak Investigation...');
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
    { logger: false }
  );

  await app.listen(3001, '0.0.0.0');
  console.log('API listening on port 3001');

  // Helper to force GC if exposed
  const gc = () => {
    if (global.gc) {
      global.gc();
      console.log('Forced Garbage Collection.');
    } else {
      console.warn('Garbage collection not exposed. Run with --expose-gc');
    }
  };

  // 1. Take Baseline Snapshot
  gc();
  console.log('Taking Baseline Snapshot...');
  v8.writeHeapSnapshot('baseline.heapsnapshot');

  // 2. Perform Load Test
  console.log('Starting Load Test (10,000 requests)...');
  const maxRequests = 10000;
  for (let i = 0; i < maxRequests; i++) {
    await fetch('http://localhost:3001/book').catch(() => {});
    await fetch('http://localhost:3001/member').catch(() => {});
    if (i % 2000 === 0) console.log(`Processed ${i} requests...`);
  }
  console.log('Load Test Complete.');

  // 3. Take Target Snapshot
  console.log('Taking Target Snapshot...');
  v8.writeHeapSnapshot('target.heapsnapshot');

  // 4. Cleanup and Final Snapshot
  console.log('Waiting and forcing GC for Final Snapshot...');
  gc();
  await new Promise(resolve => setTimeout(resolve, 3000));
  gc();
  
  console.log('Taking Final Snapshot...');
  v8.writeHeapSnapshot('final.heapsnapshot');

  await app.close();
  console.log('Investigation Complete.');
  process.exit(0);
}

bootstrap().catch(err => {
  console.error('Error during investigation:', err);
  process.exit(1);
});
