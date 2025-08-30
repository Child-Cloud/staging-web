import { cn } from "@/lib/utils";

interface StatusIndicatorProps {
  status: "online" | "offline";
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export function StatusIndicator({ 
  status, 
  size = "md", 
  showLabel = false, 
  className 
}: StatusIndicatorProps) {
  const sizeClasses = {
    sm: "w-2 h-2",
    md: "w-3 h-3", 
    lg: "w-4 h-4"
  };

  const statusConfig = {
    online: {
      color: "bg-green-500",
      label: "Online",
      textColor: "text-green-600"
    },
    offline: {
      color: "bg-red-500", 
      label: "Offline",
      textColor: "text-red-600"
    }
  };

  const config = statusConfig[status];

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div 
        className={cn(
          "rounded-full animate-pulse",
          sizeClasses[size],
          config.color
        )}
      />
      {showLabel && (
        <span className={cn("text-sm font-medium", config.textColor)}>
          {config.label}
        </span>
      )}
    </div>
  );
}