"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type AuthFormField = {
  id: string;
  label: string;
  type: string;
  placeholder?: string;
  autoComplete?: string;
};

type AuthFormProps = {
  title: string;
  description: string;
  submitLabel: string;
  fields: AuthFormField[];
  alternateHref: string;
  alternateLabel: string;
  alternatePrompt: string;
};

export function AuthForm({
  title,
  description,
  submitLabel,
  fields,
  alternateHref,
  alternateLabel,
  alternatePrompt,
}: AuthFormProps) {
  return (
    <Card className="w-full max-w-md border-border/60 shadow-lg">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-semibold tracking-tight">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
          }}
        >
          {fields.map((field) => (
            <div key={field.id} className="space-y-2">
              <Label htmlFor={field.id}>{field.label}</Label>
              <Input
                id={field.id}
                name={field.id}
                type={field.type}
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                disabled
              />
            </div>
          ))}
          <Button type="submit" className="w-full" disabled>
            {submitLabel}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Authentication wiring arrives in the next phase.
          </p>
        </form>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        {alternatePrompt}{" "}
        <Link href={alternateHref} className="font-medium text-primary hover:underline">
          {alternateLabel}
        </Link>
      </CardFooter>
    </Card>
  );
}
