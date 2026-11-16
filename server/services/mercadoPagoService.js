import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';
import dotenv from 'dotenv';

dotenv.config();

const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN || '';
let mpClient = null;

if (accessToken && accessToken.trim() !== '') {
  try {
    mpClient = new MercadoPagoConfig({ accessToken });
    console.log('[MERCADO PAGO] SDK configurado com Access Token fornecido.');
  } catch (err) {
    console.error('[MERCADO PAGO] Erro ao inicializar SDK:', err);
  }
} else {
  console.log('[MERCADO PAGO] Aviso: MERCADO_PAGO_ACCESS_TOKEN não definido. Modo de simulação/teste habilitado para desenvolvimento local.');
}

export async function createCheckoutPreference({ order, student, planName, amount, clientUrl }) {
  // If real MP token is configured, call official Mercado Pago API
  if (mpClient) {
    try {
      const preference = new Preference(mpClient);
      const payerPhone = student.phone ? student.phone.replace(/\D/g, '') : '';
      const payerCpf = student.cpf ? student.cpf.replace(/\D/g, '') : '';

      const isLocalhost = clientUrl.includes('localhost') || clientUrl.includes('127.0.0.1');

      const preferenceData = {
        items: [
          {
            id: order.plan_id,
            title: `Programa Alivia Dor - ${planName}`,
            description: `Acompanhamento e consultoria personalizada de Rodrigo Freitas`,
            quantity: 1,
            unit_price: Number(amount),
            currency_id: 'BRL',
          },
        ],
        payer: {
          name: student.name,
          email: student.email,
          ...(payerPhone ? { phone: { number: payerPhone } } : {}),
          ...(payerCpf ? { identification: { type: 'CPF', number: payerCpf } } : {}),
        },
        back_urls: {
          success: `${clientUrl}/checkout/sucesso?orderId=${order.id}`,
          failure: `${clientUrl}/checkout/falha?orderId=${order.id}`,
          pending: `${clientUrl}/checkout/pendente?orderId=${order.id}`,
        },
        ...(!isLocalhost ? { auto_return: 'approved' } : {}),
        ...(!isLocalhost ? { notification_url: `${clientUrl}/api/webhooks/mercadopago` } : {}),
        external_reference: order.id,
        statement_descriptor: 'ALIVIA DOR',
        payment_methods: {
          installments: 12,
        },
      };

      const response = await preference.create({ body: preferenceData });
      return {
        preferenceId: response.id,
        initPoint: response.init_point,
        sandboxInitPoint: response.sandbox_init_point,
        mode: 'mercadopago_live',
      };
    } catch (error) {
      console.error('[MERCADO PAGO] Erro ao gerar preferência no MP:', error);
      // Fallback gracefully to dev simulator if API call fails
    }
  }

  // Development/Test Mode: Return local checkout link
  return {
    preferenceId: `pref_sim_${order.id}`,
    initPoint: `${clientUrl}/checkout/pagar?orderId=${order.id}&simulated=true`,
    sandboxInitPoint: `${clientUrl}/checkout/pagar?orderId=${order.id}&simulated=true`,
    mode: 'simulation_dev',
  };
}

export async function getPaymentDetails(paymentId) {
  if (mpClient && paymentId && !paymentId.startsWith('sim_')) {
    try {
      const payment = new Payment(mpClient);
      const result = await payment.get({ id: paymentId });
      return result;
    } catch (error) {
      console.error('[MERCADO PAGO] Erro ao consultar pagamento na API:', error);
      throw error;
    }
  }

  // Simulation fallback
  return null;
}
