"use client";
import { useEffect } from "react";
import { resetMe } from "./useMe";

/** Put in the layouts where who-you-are can change (login, account, admin): arriving there clears what the public pages remembered about the visitor. */
export function ResetMe() {
  useEffect(() => { resetMe(); }, []);
  return null;
}
