// Maps action error codes to PT-PT text. Moves to next-intl messages when i18n is wired. // i18n
const messages: Record<string, string> = {
  too_small: "Campo obrigatório",
  too_big: "Valor demasiado longo ou alto",
  invalid_type: "Valor inválido",
  invalid_nif: "NIF inválido",
  invalid_phone: "Número de telefone inválido",
  phone_taken: "Já existe um trabalhador com este telefone",
  client_not_found: "Cliente não encontrado",
  site_not_found: "Local não encontrado",
  worker_not_found: "Trabalhador não encontrado",
  item_not_found: "Tarefa não encontrada",
  shift_not_found: "Turno não encontrado",
  rule_not_found: "Repetição não encontrada",
  invalid_date: "Data inválida",
  invalid_time: "Hora inválida",
  shift_over: "Este turno já terminou",
  shift_covered: "Este turno já tem trabalhador",
  offer_invalid: "Este link já não é válido",
  invalid_input: "Verifique os dados",
  event_not_found: "Registo não encontrado",
  reason_required: "Indique o motivo",
  import_file: "Ficheiro vazio ou grande demais",
  import_headers: "Faltam colunas obrigatórias no ficheiro",
  invite_invalid: "Este link já não é válido. Peça um novo.",
  accept_required: "Aceite o aviso de privacidade para continuar",
  qr_invalid: "Este código não é desta empresa",
  checked_in_elsewhere: "Ainda tem entrada noutro local. Registe a saída lá primeiro.",
  photo_required: "Esta tarefa precisa de foto",
  photo_too_big: "Foto demasiado grande (máx. 8 MB)",
  unsupported_image: "Use uma foto JPG ou PNG",
  invalid_image: "Foto inválida",
  issue_not_found: "Ocorrência não encontrada",
  same_start_end: "O fim tem de ser diferente do início",
};

export function errorMessage(code: string | undefined): string | undefined {
  if (!code) return undefined;
  return messages[code] ?? "Algo correu mal. Tente novamente.";
}
