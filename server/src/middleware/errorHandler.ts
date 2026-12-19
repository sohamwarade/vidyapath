import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(409).json({
        error: 'A record with this unique value already exists.',
        field: (err.meta?.target as string[] | undefined)?.join(', '),
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Requested record was not found.' });
    }
    if (err.code === 'P2003') {
      return res.status(400).json({ error: 'Invalid reference to a related record.' });
    }
  }

  if (err instanceof Error && err.message.startsWith('LIMIT_')) {
    return res.status(400).json({ error: err.message });
  }

  console.error('Unhandled API Error:', err);
  const status = (err as { status?: number })?.status ?? 500;
  const message =
    process.env.NODE_ENV === 'production' && status >= 500
      ? 'Internal server error'
      : err instanceof Error
      ? err.message
      : 'Something went wrong';

  return res.status(status).json({ error: message });
}
