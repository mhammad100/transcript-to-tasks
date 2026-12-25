import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { ProjectList, ProjectListSkeleton } from "@/components/project-list";
import { SettingsButton, SettingsProvider } from "@/components/settings";
import { getApiKeyStatus } from "@/lib/api-key";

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
      <body className="font-sans">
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

async function Settings() {
  return <SettingsButton status={await getApiKeyStatus()} />;
}
