import React from 'react';
import Badge from '../ui/badge/Badge';

interface GradeBadgeProps {
  grade: string;
  status?: 'pass' | 'fail';
}

const GradeBadge: React.FC<GradeBadgeProps> = ({ grade, status }) => {
  if (status === 'fail' || grade === 'F') {
    return <Badge color="error" size="sm">Grade {grade} (Fail)</Badge>;
  }

  if (grade === 'A+' || grade === 'A' || grade === 'A-') {
    return <Badge color="success" size="sm">Grade {grade}</Badge>;
  }

  if (grade === 'B+' || grade === 'B' || grade === 'B-') {
    return <Badge color="primary" size="sm">Grade {grade}</Badge>;
  }

  return <Badge color="warning" size="sm">Grade {grade}</Badge>;
};

export default GradeBadge;
