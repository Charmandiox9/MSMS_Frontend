import "./globals.css";
import messages from "../../messages/es.json";
import NotFoundView from "@/components/ui/NotFoundView";

export default function GlobalNotFound() {
  const text = messages.NotFound;

  return (
    <html lang="es">
      <body className="min-h-screen bg-background text-foreground antialiased">
        <NotFoundView
          code={text.title}
          title={text.subtitle}
          description={text.description}
          goBack={text.goBack}
          home={text.back}
        />
      </body>
    </html>
  );
}
