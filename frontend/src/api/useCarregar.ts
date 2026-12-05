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
