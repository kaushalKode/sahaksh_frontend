import { useEffect, useState } from "react";
import { authApi } from "./auth";

export type UsernameAvailability = "idle" | "checking" | "available" | "taken" | "error";

export function useUsernameAvailability(value: string): UsernameAvailability {
  const username = value.trim().toLowerCase();
  const [status, setStatus] = useState<UsernameAvailability>("idle");

  useEffect(() => {
    if (!username) {
      setStatus("idle");
      return;
    }
    if (!/^[a-z0-9_.-]{3,30}$/.test(username)) {
      setStatus("idle");
      return;
    }

    let active = true;
    setStatus("checking");
    const timer = window.setTimeout(() => {
      authApi.checkUsernameAvailability(username)
        .then(({ available }) => { if (active) setStatus(available ? "available" : "taken"); })
        .catch(() => { if (active) setStatus("error"); });
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [username]);

  return status;
}
