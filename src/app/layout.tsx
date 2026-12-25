import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { ProjectList, ProjectListSkeleton } from "@/components/project-list";
import { SettingsButton, SettingsProvider } from "@/components/settings";
import { getDb } from "@/db/client";
import { getSpending } from "@/db/usage";
import { fingerprint, getApiKey } from "@/lib/api-key";

import "./globals.css";

const schibsted = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Meeting Tasks", template: "%s | Meeting Tasks" },
  description: "Turn a meeting transcript into a summary and a task board.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${schibsted.variable} antialiased`}>
      {/* Browser extensions add attributes to the body before React loads. */}
      <body className="font-sans" suppressHydrationWarning>
        <SettingsProvider>
          <AppShell
            projects={
              <Suspense fallback={<ProjectListSkeleton />}>
                <ProjectList />
              </Suspense>
            }
            settings={
              <Suspense>
                <Settings />
              </Suspense>
            }
          >
            {children}
          </AppShell>
        </SettingsProvider>
      </body>
    </html>
  );
}

/** Only visitors who bring their own key have anything to set. */
async function Settings() {
  const apiKey = await getApiKey();
  if (apiKey?.source === "server") return null;
  if (!apiKey) return <SettingsButton />;
  return (
    <SettingsButton
      ownKey={{
        lastFour: apiKey.key.slice(-4),
        spending: await loadSpending(apiKey.key),
      }}
    />
  );
}

/** The app works without this figure, so a failure only hides it. */
async function loadSpending(key: string) {
  try {
    return await getSpending(getDb(), fingerprint(key));
  } catch (error) {
    console.error("[usage]", error);
  }
}
