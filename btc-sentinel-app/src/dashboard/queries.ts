import { type GetMetricSnapshots } from 'wasp/server/operations';

type GetMetricSnapshotsInput = {
  metric?: string;
  limit?: number;
  days?: number;
};

export const getMetricSnapshots: GetMetricSnapshots<GetMetricSnapshotsInput, any[]> = async (args, context) => {
  const where: any = {};
  if (args.metric) where.metric = args.metric;

  const days = args.days ?? 365;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  where.date = { gte: cutoff.toISOString().slice(0, 10) };

  return context.entities.MetricSnapshot.findMany({
    where,
    orderBy: { date: 'asc' },
    ...(args.limit ? { take: args.limit } : {}),
  });
};
