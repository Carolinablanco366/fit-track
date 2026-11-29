import { useLiveQuery } from 'dexie-react-hooks'
import { CircleAlert, CircleCheck, FileUp, RotateCcw, ShieldCheck } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { Button, Card, PageHeader, SectionTitle, useToast } from '../../components/ui'
import { obtenerEnCurso } from '../../db/entrenamientos'
import {
  deshacerImportacion,
  importarRespaldo,
  resumenActual,
  TAMANO_MAXIMO,
  validarRespaldo,
  type Respaldo,
  type ResumenDatos,
} from '../../db/respaldo'
import { cn } from '../../lib/cn'
import { fechaLarga, fechaNumerica } from '../../lib/formato'
import { FILAS_RESUMEN } from './textos'

type Paso =
  | { tipo: 'elegir' }
  | { tipo: 'validando' }
  | { tipo: 'error'; errores: string[]; archivo: string }
  | { tipo: 'vista'; respaldo: Respaldo; resumen: ResumenDatos; archivo: string }
  | { tipo: 'importando' }
  | { tipo: 'listo'; resumen: ResumenDatos }

const hora = (iso: string) => new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

export function ImportarPage() {
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const [paso, setPaso] = useState<Paso>({ tipo: 'elegir' })
  const [entiendo, setEntiendo] = useState(false)
  const entrada = useRef<HTMLInputElement>(null)
  const actuales = useLiveQuery(async () => ({ resumen: await resumenActual(), enCurso: await obtenerEnCurso() }), [])

  const leerArchivo = async (archivo: File) => {
    setEntiendo(false)
    setPaso({ tipo: 'validando' })
    if (archivo.size > TAMANO_MAXIMO) {
      setPaso({ tipo: 'error', archivo: archivo.name, errores: ['El archivo es demasiado grande para ser una copia de FIT BY CARO.'] })
      return
    }
    const v = await validarRespaldo(await archivo.text())
    setPaso(v.valido ? { tipo: 'vista', respaldo: v.respaldo, resumen: v.resumen, archivo: archivo.name } : { tipo: 'error', errores: v.errores, archivo: archivo.name })
  }

  const confirmar = async (respaldo: Respaldo, resumen: ResumenDatos) => {
    setPaso({ tipo: 'importando' })
    try {
      await importarRespaldo(respaldo)
      setPaso({ tipo: 'listo', resumen })
    } catch {
      setPaso({ tipo: 'error', archivo: '', errores: ['No se pudo importar. Tus datos actuales no se modificaron.'] })
    }
  }

  const elegirArchivo = (
    <>
      <input
        ref={entrada}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        aria-label="Archivo de copia de seguridad"
        onChange={(e) => {
          const archivo = e.target.files?.[0]
          e.target.value = ''
          if (archivo) void leerArchivo(archivo)
        }}
      />
      <Button icono={FileUp} bloque onClick={() => entrada.current?.click()}>
        Elegir archivo
      </Button>
    </>
  )

  return (
    <>
      <PageHeader titulo="Importar copia" volver />
      <div className="flex flex-col gap-4">
        {(paso.tipo === 'elegir' || paso.tipo === 'validando') && (
          <Card className="flex flex-col gap-4">
            <p className="text-cuerpo">
              Elegí un archivo de copia de FIT BY CARO desde <strong className="font-semibold">Archivos</strong> o{' '}
              <strong className="font-semibold">iCloud Drive</strong>.
            </p>
            <p className="flex gap-2 rounded-interno bg-malva-50 px-4 py-3 text-pie">
              <ShieldCheck aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-lavanda-tinta" />
              Antes de cambiar nada vas a ver qué contiene el archivo. Tus datos solo se reemplazan si lo confirmás.
            </p>
            {paso.tipo === 'validando' ? (
              <p role="status" className="text-center text-pie text-topo-texto">
                Revisando el archivo…
              </p>
            ) : (
              elegirArchivo
            )}
          </Card>
        )}

        {paso.tipo === 'error' && (
          <Card className="flex flex-col gap-4" aria-label="Archivo no válido">
            <div className="flex items-start gap-3">
              <CircleAlert aria-hidden size={22} strokeWidth={1.75} className="mt-0.5 shrink-0 text-alerta" />
              <div>
                <h2 className="text-encabezado">No se puede importar</h2>
                {paso.archivo && <p className="text-pie break-all text-topo-texto">{paso.archivo}</p>}
              </div>
            </div>
            <ul role="alert" className="flex list-disc flex-col gap-1 pl-5 text-cuerpo">
              {paso.errores.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
            <p className="text-pie text-topo-texto">Tus datos actuales no se modificaron.</p>
            {elegirArchivo}
          </Card>
        )}

        {paso.tipo === 'vista' && actuales && (
          <>
            <Card variante="destacada" className="flex flex-col gap-2" aria-label="Contenido del archivo">
              <p className="text-etiqueta uppercase text-lavanda-tinta">Copia válida</p>
              <h2 className="text-encabezado">
                Copia del {fechaLarga(new Date(paso.respaldo.exportadoEn)).toLowerCase()} · {hora(paso.respaldo.exportadoEn)}
              </h2>
              <p className="text-pie break-all text-topo-texto">
                {paso.archivo} · versión {paso.respaldo.versionApp}
              </p>
              {paso.resumen.primerEntrenamiento !== undefined && (
                <p className="cifras text-pie text-topo-texto">
                  Entrenamientos del {fechaNumerica(new Date(paso.resumen.primerEntrenamiento))} al{' '}
                  {fechaNumerica(new Date(paso.resumen.ultimoEntrenamiento!))}
                </p>
              )}
            </Card>

            <Card className="flex flex-col gap-3">
              <SectionTitle>Qué cambia</SectionTitle>
              <table className="w-full text-pie">
                <caption className="sr-only">Comparación entre el archivo y tus datos actuales</caption>
                <thead>
                  <tr className="text-left text-etiqueta uppercase text-topo-texto">
                    <th className="pb-2 font-bold">Dato</th>
                    <th className="pb-2 text-right font-bold">Actuales</th>
                    <th className="pb-2 text-right font-bold">En el archivo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-niebla/70">
                  {FILAS_RESUMEN.map(([clave, nombre]) => {
                    const a = actuales.resumen[clave] as number
                    const b = paso.resumen[clave] as number
                    return (
                      <tr key={clave}>
                        <td className="py-1.5">{nombre}</td>
                        <td className="cifras py-1.5 text-right text-topo-texto">{a}</td>
                        <td className={cn('cifras py-1.5 text-right font-semibold', b < a && 'text-alerta')}>{b}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {FILAS_RESUMEN.some(([c]) => (paso.resumen[c] as number) < (actuales.resumen[c] as number)) && (
                <p className="flex gap-2 text-pie text-alerta">
                  <CircleAlert aria-hidden size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                  El archivo tiene menos datos que los actuales en lo marcado: al importar, esos datos de más se perderían.
                </p>
              )}
              {actuales.enCurso && (
                <p className="flex gap-2 text-pie text-alerta">
                  <CircleAlert aria-hidden size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                  Tenés un entrenamiento en curso: se va a reemplazar.
                </p>
              )}
            </Card>

            <Card className="flex flex-col gap-4" aria-label="Confirmar importación">
              <p className="text-cuerpo">
                Importar <strong className="font-semibold">reemplaza todos tus datos actuales</strong> por los del archivo.
                Antes guardamos una copia de lo que tenés ahora en este iPhone, para que puedas deshacerlo.
              </p>
              <label className="flex items-start gap-3 text-cuerpo">
                <input
                  type="checkbox"
                  checked={entiendo}
                  onChange={(e) => setEntiendo(e.target.checked)}
                  className="mt-1 size-5 shrink-0 accent-lavanda-tinta"
                />
                Entiendo que mis datos actuales se reemplazarán por los de esta copia.
              </label>
              <Button variante="peligro" bloque disabled={!entiendo} onClick={() => void confirmar(paso.respaldo, paso.resumen)}>
                Reemplazar mis datos
              </Button>
              <Button variante="discreto" bloque onClick={() => navigate(-1)}>
                Cancelar
              </Button>
            </Card>
          </>
        )}

        {paso.tipo === 'importando' && (
          <Card>
            <p role="status" className="py-6 text-center text-cuerpo text-topo-texto">
              Importando tus datos…
            </p>
          </Card>
        )}

        {paso.tipo === 'listo' && (
          <Card variante="destacada" className="flex flex-col gap-4" aria-label="Importación completa">
            <div className="flex items-center gap-3">
              <CircleCheck aria-hidden size={26} strokeWidth={1.75} className="text-logro" />
              <h2 className="text-encabezado">Datos importados</h2>
            </div>
            <p className="cifras text-pie text-topo-texto">
              {paso.resumen.entrenamientos} entrenamientos, {paso.resumen.rutinas} rutinas y {paso.resumen.pesos} registros de peso.
            </p>
            <Button bloque onClick={() => navigate('/', { replace: true })}>
              Ir al inicio
            </Button>
            <Button
              variante="secundario"
              icono={RotateCcw}
              bloque
              onClick={async () => {
                await deshacerImportacion()
                mostrar('Se restauraron tus datos anteriores')
                navigate('/ajustes', { replace: true })
              }}
            >
              Deshacer importación
            </Button>
          </Card>
        )}
      </div>
    </>
  )
}
