"use client";
import { Button } from "@/components/ui/button";
export default function ConnectionError({ reset }: { reset: () => void }) { return <section className="grid gap-4 p-6"><h1 className="font-display text-h2">Connections unavailable</h1><p>Check the database configuration and try again.</p><Button onClick={reset}>Try again</Button></section>; }
