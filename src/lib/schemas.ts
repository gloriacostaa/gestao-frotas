import { z } from "zod";
import { normalizarPlaca, placaValida } from "./placa";
import { marcaOficial } from "./marcas";
import { formatarNome } from "./nome";
import { TIPOS_COMBUSTIVEL } from "./combustivel";

const km = z.coerce
  .number({ invalid_type_error: "Informe a quilometragem." })
  .int("Use um número inteiro de km.")
  .min(0, "A quilometragem não pode ser negativa.");

const texto = (campo: string) =>
  z.string({ required_error: `Informe ${campo}.` }).trim().min(1, `Informe ${campo}.`).max(80);

const data = z.coerce.date({ invalid_type_error: "Data inválida." });

export const veiculoSchema = z.object({
  placa: z
    .string({ required_error: "Informe a placa." })
    .transform(normalizarPlaca)
    .refine(placaValida, "Placa inválida. Use o formato ABC1234 ou ABC1D23."),
  marca: texto("a marca").transform((m, ctx) => {
    const oficial = marcaOficial(m);
    if (!oficial) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Escolha uma marca da lista." });
      return z.NEVER;
    }
    return oficial;
  }),
  modelo: texto("o modelo"),
  km_atual: km,
  combustivel: z.enum(TIPOS_COMBUSTIVEL, { errorMap: () => ({ message: "Selecione o tipo de combustível." }) }),
});

export const veiculoEdicaoSchema = veiculoSchema.partial();

export const saidaSchema = z.object({
  veiculo_id: z.string().uuid("Selecione um veículo."),
  colaborador: texto("o nome do colaborador").transform(formatarNome),
  data_saida: data,
  km_saida: km,
});

export const devolucaoSchema = z.object({
  km_retorno: km,
  data_retorno: data,
});
