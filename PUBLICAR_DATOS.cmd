@echo off
chcp 65001 >nul
REM PROYECTA - Convierte la exportacion del DW (03_EDA\datos) y las estimaciones de KNIME en los datos de la web (public\data)
cd /d "%~dp0"
python scripts\preparar_datos_web.py ..\03_EDA\datos public\data ..\04_Modelo_KNIME\resultados\predicciones_knime.csv
if errorlevel 1 (
  echo.
  echo No se pudo generar. Revisa que exista 03_EDA\datos\matriculas_sem5.txt y que Python tenga pandas y scikit-learn:
  echo    pip install pandas scikit-learn
) else (
  echo.
  echo Listo. Datos publicados en public\data
)
pause
