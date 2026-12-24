/**
 * Parte TypeScript do script de recarga do index.html (arquivo de /assets que falta durante uma publicação).
 * A chave e o formato do registro precisam ser os mesmos do script.
 */

const CHAVE = 'bokka:recarga-por-arquivo';

interface RegistroRecarga {
  recargas: number;
  verificacoes: number;
  arquivos: string[];
}

declare global {
  interface Window {
    /** Geradores de PDF e Excel em carregamento: o script do index.html ignora as falhas deles. */
    bokkaGeradoresCarregando?: number;
  }
}

/**
 * O app abriu: libera uma nova recarga para uma falha futura. É o único ponto que zera a contagem (trocar de versão
 * da página não zera). A lista de arquivos que já causaram recarga continua, para que o mesmo arquivo ausente não
 * recarregue a página de novo (sem laço).
 */
export const zerarRecargasAoAbrir = (): void => {
  try {
    const bruto = sessionStorage.getItem(CHAVE);
    if (!bruto) return;
    const registro = JSON.parse(bruto) as Partial<RegistroRecarga> | null;
    if (!registro || typeof registro !== 'object') return;
    sessionStorage.setItem(CHAVE, JSON.stringify({ ...registro, recargas: 0, verificacoes: 0 }));
  } catch {
    // Sem sessionStorage o script do index.html não recarrega; não há o que zerar.
  }
};

/** Marca o carregamento de um gerador de arquivo enquanto ele dura, para a falha não recarregar a página. */
export const comGeradorCarregando = async <T>(importar: () => Promise<T>): Promise<T> => {
  window.bokkaGeradoresCarregando = (window.bokkaGeradoresCarregando ?? 0) + 1;
  try {
    return await importar();
  } finally {
    window.bokkaGeradoresCarregando = Math.max(0, (window.bokkaGeradoresCarregando ?? 1) - 1);
  }
};
