import { type GetMetricSnapshots } from 'wasp/server/operations';

type GetMetricSnapshotsInput = {
  metric?: string;
  limit?: number;
};

export const getMetricSnapshots: GetMetricSnapshots<GetMetricSnapshotsInput, any[]> = async (args, context) => {
  const where: any = {};
  if (args.metric) where.metric = args.metric;

  return context.entities.MetricSnapshot.findMany({
    where,
    orderBy: { date: 'asc' },
    take: args.limit || 365,
  });
};
