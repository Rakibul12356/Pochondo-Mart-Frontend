import { cn } from '@/utils/cn';
export const MainContainer = ({
  children,
  className = ''
}) => {
  return <div className={cn('container mx-auto', className)}>{children}</div>;
};
export default MainContainer;
