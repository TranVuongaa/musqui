"use client";
import { Button } from "@/components/ui/button";
export default function CatalogError({ reset }: { reset: () => void }) { return <section className="grid gap-4 p-6"><h1 className="font-display text-h2">Catalog unavailable</h1><p>Check the database configuration and migrations, then try again.</p><Button onClick={reset}>Try again</Button></section>; }
