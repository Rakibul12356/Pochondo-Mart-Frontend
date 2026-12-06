import { cn } from '@/utils/cn';
export const MainContainer = ({
  children,
  className = ''
}) => {
  return <div className={cn('max-w-container px-4 sm:px-6', className)}>{children}</div>;
};
export default MainContainer;
