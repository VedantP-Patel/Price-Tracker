import { setupPeriodicScheduler, priceCheckWorker } from './price-check.worker';

async function main() {
  await setupPeriodicScheduler();

  priceCheckWorker.on('ready', () => {
    console.log('Price check worker is ready');
  });

  priceCheckWorker.on('completed', (job) => {
    console.log(`Completed job ${job.id}`);
  });

  priceCheckWorker.on('failed', (job, err) => {
    console.error(`Failed job ${job?.id}:`, err.message);
  });
}

main().catch((error) => {
  console.error('Worker startup error', error);
  process.exit(1);
});
