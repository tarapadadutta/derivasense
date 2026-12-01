
import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
    try {
        // Local computer: read the complete dashboard JSON.
        if (!process.env.VERCEL) {
            const filePath = path.join(
                process.cwd(),
                "public",
                "dashboard_data.json"
            );

            const fileContents = await readFile(filePath, "utf8");
            const dashboardData = JSON.parse(fileContents);

            return NextResponse.json(
                { data: dashboardData },
                {
                    status: 200,
                    headers: {
                        "Cache-Control":
                            "no-store, no-cache, must-revalidate, proxy-revalidate",
                        "Pragma": "no-cache",
                        "Expires": "0",
                    },
                }
            );
        }

        // Vercel production: continue using Neon dashboard table.
        const databaseUrl = process.env.DATABASE_URL;

        if (!databaseUrl) {
            return NextResponse.json(
                { error: "DATABASE_URL is not configured" },
                { status: 500 }
            );
        }

        const sql = neon(databaseUrl);

        const rows = await sql`
            SELECT
                id,
                as_of,
                data,
                updated_at
            FROM public.dashboard_data
            WHERE id = 1
            LIMIT 1
        `;

        if (rows.length === 0) {
            return NextResponse.json(
                { error: "Dashboard data not found" },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { data: rows[0].data },
            {
                status: 200,
                headers: {
                    "Cache-Control":
                        "no-store, no-cache, must-revalidate, proxy-revalidate",
                    "Pragma": "no-cache",
                    "Expires": "0",
                },
            }
        );

    } catch (error) {
        console.error("Dashboard API error:", error);

        return NextResponse.json(
            {
                error:
                    error instanceof Error
                        ? error.message
                        : "Failed to load dashboard data",
            },
            { status: 500 }
        );
    }
}
