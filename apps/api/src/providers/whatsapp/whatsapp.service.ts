import axios from "axios";

import { env } from "../../config/env.js";

export const whatsappService = {
  async sendTextMessage(to: string, body: string) {
    if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
      return {
        success: false,
        providerMessageId: null,
        error: "whatsapp_not_configured"
      };
    }

    try {
      const response = await axios.post(
        `https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to,
          type: "text",
          text: {
            preview_url: false,
            body
          }
        },
        {
          headers: {
            Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`
          }
        }
      );

      return {
        success: true,
        providerMessageId: response.data?.messages?.[0]?.id ?? null,
        error: null
      };
    } catch (error: any) {
      return {
        success: false,
        providerMessageId: null,
        error: error.response?.data?.error?.message ?? error.message ?? "whatsapp_send_failed"
      };
    }
  }
};
