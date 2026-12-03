import { useEffect, useState } from 'react';
import { useClinicaDisponivel } from '../../services/authService';
import { erroFormatoCodigo } from './validacaoRegistro';
import type { EstadoCodigo } from './validacaoRegistro';

/**
 * Checagem ao vivo do código da clínica: consulta 500 ms depois da última tecla, só com o formato já certo.
 * `recusado` é o código que o servidor recusou no envio (alguém o pegou entre a checagem e o envio).
 */
export const useChecagemCodigo = (codigo: string, recusado: string | null): EstadoCodigo => {
  const [consulta, setConsulta] = useState<string | null>(null);
  const formatoOk = !erroFormatoCodigo(codigo);
  useEffect(() => {
    if (!formatoOk) {
      setConsulta(null);
      return;
    }
    const t = window.setTimeout(() => setConsulta(codigo), 500);
    return () => window.clearTimeout(t);
  }, [codigo, formatoOk]);
  const disponivelQ = useClinicaDisponivel(formatoOk ? consulta : null);

  if (!formatoOk) return 'vazio';
  if (codigo === recusado) return 'ocupado';
  if (consulta !== codigo || disponivelQ.isFetching) return 'verificando';
  if (disponivelQ.data) return disponivelQ.data.disponivel ? 'livre' : 'ocupado';
  return disponivelQ.isError ? 'desconhecido' : 'verificando';
};
