import type {Lead} from "@db/repositories/lead.repository";

const PRIORITIES = ["SEGERA", "TINGGI", "NORMAL", "RENDAH", "SELESAI"] as const;

interface FollowUpInput extends Pick<Lead, "temperature" | "stage" | "closedAt" | "firstSeenAt" | "firstRepliedAt"> {
    lastInboundAt: Date | null;
    lastOutboundAt: Date | null;
    responseType: string | null;
    quote?: string | null;
    eventAt?: Date | null;
}

export function salesStage(lead: Pick<Lead, "stage" | "closedAt" | "firstRepliedAt">): Lead["stage"] {
    if (lead.closedAt) return "CLOSED";
    if (lead.stage === "CHAT_STARTED" && lead.firstRepliedAt) return "REPLIED";
    return lead.stage;
}

/** Operational urgency only. A temperature or message can never confirm a sale. */
export function followUp(lead: FollowUpInput, now: number) {
    const stage = salesStage(lead);
    const inbound = lead.lastInboundAt ?? lead.firstSeenAt;
    const outbound = lead.lastOutboundAt ?? lead.firstRepliedAt;
    const awaitingReply = stage !== "CLOSED" && stage !== "LOST"
        && inbound !== null && (!outbound || inbound > outbound);
    const waitingMinutes = awaitingReply ? Math.max(0, Math.floor((now - inbound.getTime()) / 60_000)) : null;
    const result = (priority: typeof PRIORITIES[number], priorityReason: string, nextAction: string) => ({
        priority,
        priorityReason,
        nextAction,
        lastInboundAt: inbound?.toISOString() ?? null,
        lastOutboundAt: outbound?.toISOString() ?? null,
        waitingMinutes,
    });

    if (stage === "CLOSED") {
        return result("SELESAI", "Closing terkonfirmasi.", "Cek nilai transaksi yang tercatat.");
    }
    if (stage === "LOST") {
        return result("SELESAI", "Peluang ditutup tanpa transaksi.", "Tinjau alasan kehilangan lead.");
    }
    if (lead.responseType === "Menolak" || lead.responseType === "Di luar topik") {
        return result("RENDAH", "Respons terakhir menunjukkan penolakan atau topik lain.", "Periksa konteks dan hormati pilihan pelanggan.");
    }
    if (waitingMinutes !== null) {
        if (lead.temperature === "HOT" || stage === "CLOSING" || lead.responseType === "Komitmen") {
            const text=lead.eventAt?.getTime()===inbound?.getTime()?lead.quote??"":"";
            const nextAction=/\b(invoice|nota|tagihan)\b/i.test(text)
                ? "Konfirmasi jumlah dan nama pemesan, lalu siapkan invoice."
                : /\b(rekening|total|ongkir)\b/i.test(text)
                ? "Konfirmasi alamat dan total termasuk ongkir sebelum memberikan petunjuk pembayaran."
                : /\b(tahan|simpan|reservasi)\b/i.test(text)
                ? "Cek ketersediaan dan sepakati batas waktu reservasi stok."
                : "Periksa permintaan terakhir dan konfirmasi langkah pembelian.";
            return result("SEGERA", "Minat beli kuat dan pesan masuk terakhir belum dibalas.", nextAction);
        }
        if (lead.responseType === "Keberatan") {
            return result("TINGGI", "Lead menyampaikan keberatan yang menunggu respons.", "Tinjau kendala dan tawarkan alternatif yang sesuai.");
        }
        if (waitingMinutes >= 15 || lead.temperature === "WARM" || stage === "QUALIFIED") {
            return result("TINGGI", waitingMinutes >= 15 ? "Pesan menunggu balasan minimal 15 menit." : "Prospek berminat menunggu balasan.",
                "Tinjau pesan terbaru dan jawab kebutuhan pelanggan.");
        }
        return result("NORMAL", "Ada pesan masuk yang belum dibalas.", "Baca pesan baru dan periksa kebutuhan pelanggan.");
    }
    if (stage === "CLOSING" || lead.temperature === "HOT") {
        return result("NORMAL", "Belum ada balasan baru setelah respons CS.", "Periksa jadwal tindak lanjut yang disepakati.");
    }
    return result("RENDAH", "Belum ada pesan baru yang menunggu jawaban.", "Pantau percakapan berikutnya.");
}

export type FollowUp = ReturnType<typeof followUp>;

export function compareFollowUp(a: FollowUp, b: FollowUp): number {
    return PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority)
        || (b.waitingMinutes ?? -1) - (a.waitingMinutes ?? -1);
}
