# -*- coding: utf-8 -*-
"""
PROYECTA - Prepara los archivos de datos de la aplicación web (public/data/*.json).

Entrada: la exportación del Data Warehouse (matriculas_sem5.txt, generada por EXPORTAR_PARA_EDA.cmd).
Si la exportación trae la columna `nota_estimada` (predicción escrita por KNIME en el DW), se usa tal cual.
Si no, se entrena un modelo de DEMOSTRACIÓN (Random Forest) solo para que la web tenga datos que mostrar.

Uso: python preparar_datos_web.py <carpeta_exportacion> <carpeta_public_data> [predicciones_knime.csv]
Si se indica predicciones_knime.csv (salida del workflow de KNIME), la web usa el Gradient Boosted Trees de KNIME
y calcula las métricas de todos los métodos con esas estimaciones.
"""
import sys, os, json, datetime as dt
import numpy as np, pandas as pd
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

SRC, OUT = sys.argv[1], sys.argv[2]
KNIME = sys.argv[3] if len(sys.argv) > 3 and os.path.exists(sys.argv[3]) else None
os.makedirs(OUT, exist_ok=True)

df = pd.read_csv(os.path.join(SRC, 'matriculas_sem5.txt'), sep='|', skiprows=[1], na_values=['NULL'], skipinitialspace=True, encoding='utf-8-sig')
df.columns = [c.strip() for c in df.columns]
num = ['pct_puntos_sem5', 'puntos_sem5', 'puntos_posibles_sem5', 'pct_examen_I', 'tasa_entrega_sem5', 'entregas_tardias_sem5',
       'tasa_asistencia_sem5', 'tutorias_sem5', 'tutorias_post_sem5', 'carga_periodo', 'reprobadas_previas', 'edad',
       'promedio_bachillerato', 'horas_trabajo_semana', 'nota_final', 'creditos']
for c in num:
    df[c] = pd.to_numeric(df[c], errors='coerce')
for c in ['area', 'modalidad', 'estado', 'periodo', 'asignatura', 'tipo_colegio', 'trabaja', 'sexo']:
    df[c] = df[c].astype(str).str.strip()

# ----------------------------------------------------------------- variables del modelo
def features(d):
    X = pd.DataFrame({
        'pct_puntos_sem5': d.pct_puntos_sem5.fillna(0), 'pct_examen_I': d.pct_examen_I.fillna(0),
        'tasa_entrega_sem5': d.tasa_entrega_sem5.fillna(1), 'entregas_tardias_sem5': d.entregas_tardias_sem5.fillna(0),
        'tasa_asistencia_sem5': d.tasa_asistencia_sem5.fillna(0.87), 'sin_asistencia': d.tasa_asistencia_sem5.isna().astype(int),
        'tutorias_sem5': d.tutorias_sem5.fillna(0), 'carga_periodo': d.carga_periodo, 'reprobadas_previas': d.reprobadas_previas,
        'promedio_bachillerato': d.promedio_bachillerato.fillna(84), 'horas_trabajo_semana': d.horas_trabajo_semana.fillna(0),
        'colegio_publico': (d.tipo_colegio == 'Público').astype(int), 'edad': d.edad.fillna(20)})
    for a in ['Ciencias', 'Humanidades', 'Idiomas', 'Informática', 'Matemáticas', 'Negocios']:
        X['area_' + a] = (d.area == a).astype(int)
    for m in ['Teledocencia', 'Virtual']:
        X['mod_' + m] = (d.modalidad == m).astype(int)
    return X

valid = df[df.estado.isin(['Aprobado', 'Reprobado'])]
train = valid[valid.periodo.str.startswith('2025')]
test = valid[valid.periodo.str.startswith('2026')]
Xtr, ytr, Xte, yte = features(train), train.nota_final, features(test), test.nota_final

rf = RandomForestRegressor(n_estimators=300, min_samples_leaf=8, random_state=2026, n_jobs=-1).fit(Xtr, ytr)
gbt = GradientBoostingRegressor(max_depth=4, random_state=2026).fit(Xtr, ytr)   # mismo tipo de modelo que el principal de KNIME
importancia = sorted(zip(Xtr.columns, gbt.feature_importances_), key=lambda t: -t[1])[:8]
lr = LinearRegression().fit(Xtr, ytr)

def metricas(pred, y):
    pred, y = np.asarray(pred, float), np.asarray(y, float)
    yt, yp = y < 65, pred < 65
    tp = int((yt & yp).sum())
    return {'mae': round(float(mean_absolute_error(y, pred)), 2), 'rmse': round(float(np.sqrt(mean_squared_error(y, pred))), 2),
            'r2': round(float(r2_score(y, pred)), 3), 'recall': round(tp / max(1, int(yt.sum())), 3),
            'precision': round(tp / max(1, int(yp.sum())), 3)}

if KNIME:
    origen = 'knime'
    kn = pd.read_csv(KNIME, encoding='utf-8-sig')
    kn.columns = [c.strip() for c in kn.columns]
    df = df.merge(kn[['matricula_id', 'pred_gbt']], on='matricula_id', how='left')
    df['nota_estimada'] = np.clip(df.pred_gbt, 0, 100)   # modelo principal: Gradient Boosted Trees (menor MAE en 2026)
    pr = kn[kn.nota_final.notna()]            # prueba: 2026 con nota (igual que en KNIME)
    y = pr.nota_final
    modelos = [
        {'nombre': 'Duplicar el I Parcial', 'tipo': 'Regla', **metricas(pr.base_x2, y)},
        {'nombre': 'Mantener el % de la semana 5', 'tipo': 'Regla', **metricas(pr.base_prop, y)},
        {'nombre': 'Regresión lineal', 'tipo': 'Modelo', **metricas(pr.pred_lr, y)},
        {'nombre': 'Random Forest', 'tipo': 'Modelo', **metricas(pr.pred_rf, y)},
        {'nombre': 'Gradient Boosted Trees (principal)', 'tipo': 'Modelo', **metricas(pr.pred_gbt, y)},
    ]
    n_prueba = int(len(pr))
else:
    origen = 'demostracion'
    df['nota_estimada'] = np.clip(rf.predict(features(df)), 0, 100)
    dup = np.clip(2 * test.puntos_sem5, 0, 100)
    prop = np.clip(100 * test.pct_puntos_sem5.fillna(0), 0, 100)
    est_test = df.set_index('matricula_id').loc[test.matricula_id, 'nota_estimada'].values
    modelos = [
        {'nombre': 'Duplicar el I Parcial', 'tipo': 'Regla', **metricas(dup.values, yte.values)},
        {'nombre': 'Mantener el % de la semana 5', 'tipo': 'Regla', **metricas(prop.values, yte.values)},
        {'nombre': 'Regresión lineal', 'tipo': 'Modelo', **metricas(lr.predict(Xte), yte.values)},
        {'nombre': 'Random Forest (demostración)', 'tipo': 'Modelo', **metricas(est_test, yte.values)},
    ]
    n_prueba = int(len(test))
mae_modelo = modelos[-1]['mae']

# ----------------------------------------------------------------- simulador (efecto de tutorías y asistencia)
Xs = Xtr.copy(); Xs['tutorias_post_sem5'] = train.tutorias_post_sem5.fillna(0).values
sim = LinearRegression().fit(Xs, ytr)
coef = dict(zip(Xs.columns, sim.coef_))
simulador = {'puntos_por_tutoria': round(float(coef['tutorias_post_sem5']), 2),
             'puntos_por_10pct_asistencia': round(float(coef['tasa_asistencia_sem5']) * 0.10, 2),
             'puntos_por_10pct_entregas': round(float(coef['tasa_entrega_sem5']) * 0.10, 2),
             'max_tutorias': 8}
if KNIME:
    # Coeficientes del Linear Regression Learner del simulador en KNIME (workflow PROYECTA_Modelo_Nota, 2025, 9,079 matrículas)
    simulador.update({'puntos_por_tutoria': 1.75, 'puntos_por_10pct_asistencia': 1.43, 'puntos_por_10pct_entregas': 0.16})

# ----------------------------------------------------------------- período en curso
actual = sorted(df.periodo.unique())[-1]
cur = df[df.periodo == actual].copy()
def riesgo(n):
    return 'alto' if n < 65 else ('medio' if n < 75 else 'bajo')
cur['riesgo'] = cur.nota_estimada.map(riesgo)
estudiantes = []
for r in cur.itertuples(index=False):
    estudiantes.append({
        'id': int(r.matricula_id), 'cuenta': str(int(r.estudiante_key)).zfill(4), 'seccion': int(r.seccion_key),
        'asignatura': r.asignatura, 'area': r.area, 'modalidad': r.modalidad,
        'pct5': round(float(r.pct_puntos_sem5), 3) if pd.notna(r.pct_puntos_sem5) else None,
        'puntos5': round(float(r.puntos_sem5), 1), 'posibles5': round(float(r.puntos_posibles_sem5), 1),
        'examen1': round(float(r.pct_examen_I), 3) if pd.notna(r.pct_examen_I) else None,
        'entregas': round(float(r.tasa_entrega_sem5), 3) if pd.notna(r.tasa_entrega_sem5) else None,
        'tardias': int(r.entregas_tardias_sem5) if pd.notna(r.entregas_tardias_sem5) else 0,
        'asistencia': round(float(r.tasa_asistencia_sem5), 3) if pd.notna(r.tasa_asistencia_sem5) else None,
        'tutorias5': int(r.tutorias_sem5), 'carga': int(r.carga_periodo), 'reprobadasPrevias': int(r.reprobadas_previas),
        'trabaja': r.trabaja, 'horas': int(r.horas_trabajo_semana) if pd.notna(r.horas_trabajo_semana) else 0,
        'estimada': round(float(r.nota_estimada), 1), 'riesgo': riesgo(r.nota_estimada)})

# número de cuenta real (8 dígitos) desde la dimensión de estudiantes, si se exportó
cuentas_path = os.path.join(SRC, 'estudiantes_cuentas.txt')
if os.path.exists(cuentas_path):
    ct = pd.read_csv(cuentas_path, sep='|', skiprows=[1], skipinitialspace=True, dtype=str, encoding='utf-8-sig')
    ct.columns = [c.strip() for c in ct.columns]
    mapa = dict(zip(ct.estudiante_key.str.strip(), ct.numero_cuenta.str.strip()))
    for e, r in zip(estudiantes, cur.itertuples(index=False)):
        e['cuenta'] = mapa.get(str(int(r.estudiante_key)), e['cuenta'])

secs = []
for sid, g in cur.groupby('seccion_key'):
    secs.append({'id': int(sid), 'codigo': f'{g.asignatura.iloc[0]}-{actual}-{int(sid) % 100:02d}', 'asignatura': g.asignatura.iloc[0],
                 'area': g.area.iloc[0], 'modalidad': g.modalidad.iloc[0], 'estudiantes': int(len(g)),
                 'enRiesgo': int((g.riesgo == 'alto').sum()), 'atencion': int((g.riesgo == 'medio').sum()),
                 'promedio': round(float(g.nota_estimada.mean()), 1)})
seccion_codigos = os.path.join(SRC, 'secciones_codigos.txt')
if os.path.exists(seccion_codigos):
    sc = pd.read_csv(seccion_codigos, sep='|', skiprows=[1], skipinitialspace=True, dtype=str, encoding='utf-8-sig')
    sc.columns = [c.strip() for c in sc.columns]
    m = dict(zip(sc.seccion_key.str.strip(), sc.codigo_seccion.str.strip()))
    for s in secs:
        s['codigo'] = m.get(str(s['id']), s['codigo'])

nombres = {'MAT101': 'Introducción al Álgebra', 'MAT102': 'Álgebra', 'MAT103': 'Geometría y Trigonometría', 'MAT109': 'Cálculo I',
           'MAT105': 'Álgebra Lineal', 'MAT301': 'Estadística I', 'FIS201': 'Física I', 'QUI101': 'Química General',
           'LCC104': 'Ofimática Avanzada', 'PRO101': 'Programación I', 'BDD201': 'Bases de Datos I', 'RED201': 'Redes I',
           'EIE1': 'Inglés I', 'EIE2': 'Inglés II', 'ESP103': 'Comunicación Oral y Escrita', 'HIS101': 'Historia de Honduras',
           'SOS101': 'Sociología', 'FIL101': 'Filosofía', 'ADM102': 'Administración I', 'CON101': 'Contabilidad I'}

hist = []
# "No aprobó" = reprobó con nota menor a 65, se retiró (RET) o abandonó sin derecho (SD): lo que la tutoría busca evitar
for (per, area), g in df.groupby(['periodo', 'area']):
    hist.append({'periodo': per, 'area': area, 'matriculas': int(len(g)), 'reprobacion': round(float((g.estado != 'Aprobado').mean()), 3)})

meta = {'periodoActual': actual, 'semana': 5, 'semanasPeriodo': 11, 'notaMinima': 65, 'generado': dt.date.today().isoformat(),
        'origenEstimaciones': origen, 'maeModelo': mae_modelo, 'modelos': modelos, 'simulador': simulador,
        'importancia': [{'variable': v, 'importancia': round(float(i), 3)} for v, i in importancia],
        'nombresAsignaturas': nombres, 'entrenamiento': {'periodos': '2025-Q1 a 2025-Q4', 'n': int(((df.periodo.str.startswith('2025')) & df.nota_final.notna()).sum()) if KNIME else int(len(train))},
        'prueba': {'periodos': '2026-Q1 y 2026-Q2', 'n': n_prueba}}
json.dump(meta, open(os.path.join(OUT, 'meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(secs, open(os.path.join(OUT, 'secciones.json'), 'w', encoding='utf-8'), ensure_ascii=False)
json.dump(estudiantes, open(os.path.join(OUT, 'estudiantes.json'), 'w', encoding='utf-8'), ensure_ascii=False)
json.dump(hist, open(os.path.join(OUT, 'historico.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print(actual, len(estudiantes), 'matrículas,', len(secs), 'secciones; origen', origen)
print(json.dumps(modelos, ensure_ascii=False, indent=1)); print(simulador)
