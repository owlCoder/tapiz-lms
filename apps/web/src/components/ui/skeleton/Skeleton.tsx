// components/skeletons/Skeleton.tsx
interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = "" }) => {
  return <div className={`animate-pulse bg-gray-100 rounded-md ${className}`} />;
};
