import { useCallback, useEffect, useState } from 'react'
import { comoErroApi, type ErroApi } from './http'

export function useCarregar<T>(buscar: () => Promise<T>, dependencias: unknown[]) {
  const [dados, setDados] = useState<T>()
  const [erro, setErro] = useState<ErroApi>()
  const [carregando, setCarregando] = useState(true)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true
    setCarregando(true)
    buscar()
      .then((resultado) => {
        if (ativo) {
          setDados(resultado)
          setErro(undefined)
        }
      })
      .catch((falha) => ativo && setErro(comoErroApi(falha)))
      .finally(() => ativo && setCarregando(false))
    return () => {
      ativo = false
    }
  }, [...dependencias, versao])

  const recarregar = useCallback(() => setVersao((v) => v + 1), [])
  return { dados, erro, carregando, recarregar }
}

export function useAcao() {
  const [erro, setErro] = useState<ErroApi>()
  const [enviando, setEnviando] = useState(false)
  const [falhas, setFalhas] = useState(0)

  const executar = useCallback(async <T,>(acao: () => Promise<T>): Promise<T | undefined> => {
    setEnviando(true)
    setErro(undefined)
    try {
      return await acao()
    } catch (falha) {
      setErro(comoErroApi(falha))
      setFalhas((n) => n + 1)
      return undefined
    } finally {
      setEnviando(false)
    }
  }, [])

  const limpar = useCallback(() => setErro(undefined), [])
  return { erro, enviando, falhas, executar, limpar }
}
