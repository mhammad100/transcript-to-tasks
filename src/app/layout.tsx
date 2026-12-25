import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { ProjectList, ProjectListSkeleton } from "@/components/project-list";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Meeting Tasks", template: "%s | Meeting Tasks" },
  description: "Turn a meeting transcript into a summary and a list of tasks.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} antialiased`}>
      <body className="font-sans">
        <AppShell
          projects={
            <Suspense fallback={<ProjectListSkeleton />}>
              <ProjectList />
            </Suspense>
          }
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
