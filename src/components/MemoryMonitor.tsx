import { useEffect, useState } from "react";

interface MemoryInfo {
  used: number;
  total: number;
  limit: number;
}

export default function MemoryMonitor() {
  const [memory, setMemory] = useState<MemoryInfo>({
    used: 0,
    total: 0,
    limit: 0,
  });

  useEffect(() => {
    const update = () => {
      const perf = performance as Performance & {
        memory?: {
          usedJSHeapSize: number;
          totalJSHeapSize: number;
          jsHeapSizeLimit: number;
        };
      };

      if (!perf.memory) return;

      setMemory({
        used: perf.memory.usedJSHeapSize / 1024 / 1024,
        total: perf.memory.totalJSHeapSize / 1024 / 1024,
        limit: perf.memory.jsHeapSizeLimit / 1024 / 1024,
      });
    };

    update();

    const timer = window.setInterval(update, 500);

    return () => clearInterval(timer);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        top: 12,
        left: 12,
        zIndex: 9999,
        background: "rgba(0,0,0,.75)",
        color: "#fff",
        padding: "10px 14px",
        borderRadius: 6,
        fontFamily: "monospace",
        fontSize: 14,
        lineHeight: 1.6,
      }}
    >
      <div>Used: {memory.used.toFixed(2)} MB</div>
      <div>Total: {memory.total.toFixed(2)} MB</div>
      <div>Limit: {memory.limit.toFixed(0)} MB</div>
    </div>
  );
}
