import { type CreateAlert, type UpdateAlert, type DeleteAlert } from 'wasp/server/operations';

type CreateAlertInput = {
  metric: string;
  condition: string;
  threshold: number;
  cooldownHours?: number;
};

type UpdateAlertInput = {
  id: string;
  enabled?: boolean;
  threshold?: number;
  condition?: string;
  cooldownHours?: number;
};

type DeleteAlertInput = {
  id: string;
};

export const createAlert: CreateAlert<CreateAlertInput, any> = async (args, context) => {
  if (!context.user) throw new Error('Not authenticated');

  return context.entities.Alert.create({
    data: {
      metric: args.metric,
      condition: args.condition,
      threshold: args.threshold,
      cooldownHours: args.cooldownHours ?? 24,
      user: { connect: { id: context.user.id } },
    },
  });
};

export const updateAlert: UpdateAlert<UpdateAlertInput, any> = async (args, context) => {
  if (!context.user) throw new Error('Not authenticated');

  const alert = await context.entities.Alert.findUnique({ where: { id: args.id } });
  if (!alert || alert.userId !== context.user.id) throw new Error('Not found');

  return context.entities.Alert.update({
    where: { id: args.id },
    data: {
      ...(args.enabled !== undefined && { enabled: args.enabled }),
      ...(args.threshold !== undefined && { threshold: args.threshold }),
      ...(args.condition !== undefined && { condition: args.condition }),
      ...(args.cooldownHours !== undefined && { cooldownHours: args.cooldownHours }),
    },
  });
};

export const deleteAlert: DeleteAlert<DeleteAlertInput, any> = async (args, context) => {
  if (!context.user) throw new Error('Not authenticated');

  const alert = await context.entities.Alert.findUnique({ where: { id: args.id } });
  if (!alert || alert.userId !== context.user.id) throw new Error('Not found');

  return context.entities.Alert.delete({ where: { id: args.id } });
};
