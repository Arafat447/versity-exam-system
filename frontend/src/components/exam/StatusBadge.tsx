import React from 'react';
import Badge from '../ui/badge/Badge';
import type { ExamStatus } from '../../types/exam.types';

interface StatusBadgeProps {
  status: ExamStatus | string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  switch (status?.toLowerCase()) {
    case 'published':
      return <Badge color="success" size="sm">Published</Badge>;
    case 'ongoing':
      return <Badge color="primary" size="sm">Ongoing</Badge>;
    case 'ended':
      return <Badge color="dark" size="sm">Ended</Badge>;
    case 'draft':
    default:
      return <Badge color="warning" size="sm">Draft</Badge>;
  }
};

export default StatusBadge;
