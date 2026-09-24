export class HttpError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}
export const notFound = (what = "Recurso") => new HttpError(404, `${what} não encontrado`);
export const forbidden = () => new HttpError(403, "Sem acesso");
