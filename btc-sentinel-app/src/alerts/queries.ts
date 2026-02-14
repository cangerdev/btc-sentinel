import { type GetAlerts } from 'wasp/server/operations';
import { type AuthUser } from 'wasp/auth';

export const getAlerts: GetAlerts<void, any[]> = async (_args, context) => {
  if (!context.user) throw new Error('Not authenticated');

  return context.entities.Alert.findMany({
    where: { userId: context.user.id },
    orderBy: { createdAt: 'desc' },
  });
};
