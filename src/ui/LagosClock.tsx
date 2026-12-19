import { useEffect, useState } from 'react';

const FORMAT = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Lagos' });

function lagosTime(): string {
  return FORMAT.format(new Date());
}

export function LagosClock() {
  const [time, setTime] = useState(lagosTime);

  useEffect(() => {
    const timer = window.setInterval(() => setTime(lagosTime()), 10_000);
    return () => window.clearInterval(timer);
  }, []);

  const [hours, minutes] = time.split(':');
  return (
    <span className="label-mono whitespace-nowrap" title="Time in Lagos">
      Lagos {hours}
      <span className="animate-[clock-colon_1s_steps(1)_infinite]">:</span>
      {minutes} WAT
    </span>
  );
}
