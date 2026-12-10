import { createApp } from '../server.ts';

let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(req: any, res: any) {
  try {
    appPromise ??= createApp();
    const app = await appPromise;
    return app(req, res);
  } catch (error) {
    console.error('Vercel API startup error:', error);
    return res.status(500).json({
      error: 'Server startup failed. Check Vercel function logs.',
    });
  }
}
