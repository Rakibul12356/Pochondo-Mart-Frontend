import { cn } from '@/utils/cn';

export function MainContainer({ children, className = '' }) {
  return <div className={cn('max-w-container', className)}>{children}</div>;
}

export default MainContainer;
