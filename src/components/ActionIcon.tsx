import {
  Award,
  BookX,
  Calendar,
  Clock,
  FileWarning,
  HeartHandshake,
  MailWarning,
  MessageCircle,
  ShieldAlert,
  UserX,
} from 'lucide-react';
import type { ActionIconName } from '../types';

interface ActionIconProps {
  name: ActionIconName;
  className?: string;
}

export function ActionIcon({ name, className = 'w-4 h-4' }: ActionIconProps) {
  switch (name) {
    case 'user-x':
      return <UserX className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'shield-alert':
      return <ShieldAlert className={className} />;
    case 'book-x':
      return <BookX className={className} />;
    case 'mail-warning':
      return <MailWarning className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'file-warning':
      return <FileWarning className={className} />;
    case 'heart-handshake':
      return <HeartHandshake className={className} />;
    case 'message-circle':
    default:
      return <MessageCircle className={className} />;
  }
}
