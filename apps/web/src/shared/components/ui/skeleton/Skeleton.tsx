// components/skeletons/Skeleton.tsx
interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = "" }) => {
  return <div aria-hidden="true" className={`skeleton ${className}`} />;
};
