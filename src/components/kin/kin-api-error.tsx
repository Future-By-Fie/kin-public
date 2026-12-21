import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function KinApiErrorNotice({ message }: { message: string }) {
  if (!message) return null;
  return (
    <Alert variant="destructive" className="fixed left-4 right-4 top-4 z-[60] mx-auto max-w-lg">
      <AlertTitle>There was a problem</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
