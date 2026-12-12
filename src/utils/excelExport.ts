import { EmployeeResponse } from '../types/climate';
import { analyzeClimateResponses, getTrafficLightLabel, getTrafficLight } from './climateAnalytics';
import { DIMENSIONES_OFICIALES, ITEMS_OFICIALES, PLANES_ACCION_INICIALES } from '../data/instrumentoOficial';

export interface ExcelExportOptions {
  companyName: string;
  department?: string;
  evaluatedDate?: string;
  responses: EmployeeResponse[];
}

/**
 * Generates an Excel-ready XML (.xls) spreadsheet with multi-sheet workbook,
 * corporate styling, traffic-light coloring, dimension indicators, global index,
 * strengths, critical areas, department breakdown and action plans.
 * 
 * Works natively in Microsoft Excel, LibreOffice Calc, Apple Numbers and Google Sheets.
 */
export function generateExcelClimateReport(options: ExcelExportOptions): string {
  const {
    companyName = 'Organización',
    department = 'Toda la Organización',
    evaluatedDate = new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' }),
    responses
  } = options;

  const stats = analyzeClimateResponses(responses);
  const overallLight = getTrafficLightLabel(stats.overallStatus);

  // XML Header and Styles definition
  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
  <Title>Informe de Clima Laboral - ${escapeXml(companyName)}</Title>
  <Subject>Estudio de Clima Laboral y Plan de Mejora Organizacional</Subject>
  <Author>Workplace Climate Assessment by Optimun Talent</Author>
  <Created>${new Date().toISOString()}</Created>
 </DocumentProperties>
 <Styles>
  <!-- Base Default -->
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center"/>
   <Borders/>
   <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Color="#0F172A"/>
   <Interior/>
   <NumberFormat/>
   <Protection/>
  </Style>

  <!-- Title & Headers -->
  <Style ss:ID="HeaderBrand">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="16" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="SubHeaderBrand">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#94A3B8"/>
   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="TableHeader">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
   </Borders>
   <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>
  </Style>

  <!-- KPI Cards -->
  <Style ss:ID="KpiLabel">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="9" ss:Bold="1" ss:Color="#64748B"/>
   <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
   <Borders>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
   </Borders>
  </Style>
  <Style ss:ID="KpiValue">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="18" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
   </Borders>
  </Style>

  <!-- Semáforos -->
  <Style ss:ID="BadgeGreen">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#A7F3D0"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#A7F3D0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#A7F3D0"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#A7F3D0"/>
   </Borders>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#047857"/>
   <Interior ss:Color="#D1FAE5" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="BadgeYellow">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FDE68A"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FDE68A"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FDE68A"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FDE68A"/>
   </Borders>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#B45309"/>
   <Interior ss:Color="#FEF3C7" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="BadgeRed">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FECDD3"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FECDD3"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FECDD3"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FECDD3"/>
   </Borders>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#BE123C"/>
   <Interior ss:Color="#FFE4E6" ss:Pattern="Solid"/>
  </Style>

  <!-- Data Rows -->
  <Style ss:ID="DataRow">
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
   </Borders>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#1E293B"/>
  </Style>
  <Style ss:ID="DataRowBold">
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
   </Borders>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
  </Style>
  <Style ss:ID="DataRowCenter">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
   </Borders>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#1E293B"/>
  </Style>
  <Style ss:ID="DataRowNumber">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
   </Borders>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
   <NumberFormat ss:Format="0.00"/>
  </Style>
  <Style ss:ID="DataRowPercent">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
   </Borders>
   <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#0F172A"/>
   <NumberFormat ss:Format="0.0%"/>
  </Style>
  <Style ss:ID="SectionTitle">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
   <Font ss:FontName="Calibri" ss:Size="12" ss:Bold="1" ss:Color="#0F172A"/>
   <Interior ss:Color="#E2E8F0" ss:Pattern="Solid"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
   </Borders>
  </Style>
 </Styles>

 <!-- ========================================================= -->
 <!-- HOJA 1: RESUMEN Y DIMENSIONES -->
 <!-- ========================================================= -->
 <Worksheet ss:Name="Resumen e Índice Global">
  <Table ss:DefaultRowHeight="20" x:FullColumns="1" x:FullRows="1">
   <Column ss:Width="30"/>
   <Column ss:Width="220"/>
   <Column ss:Width="120"/>
   <Column ss:Width="90"/>
   <Column ss:Width="90"/>
   <Column ss:Width="130"/>
   <Column ss:Width="100"/>
   <Column ss:Width="180"/>

   <!-- Encabezado de Marca -->
   <Row ss:Height="28">
    <Cell ss:MergeAcross="7" ss:StyleID="HeaderBrand">
     <Data ss:Type="String">  WORKPLACE CLIMATE ASSESSMENT BY OPTIMUN TALENT</Data>
    </Cell>
   </Row>
   <Row ss:Height="20">
    <Cell ss:MergeAcross="7" ss:StyleID="SubHeaderBrand">
     <Data ss:Type="String">  Empresa: ${escapeXml(companyName)} | Filtro: ${escapeXml(department)} | Emisión: ${escapeXml(evaluatedDate)}</Data>
    </Cell>
   </Row>
   <Row ss:Height="12"><Cell ss:MergeAcross="7"/></Row>

   <!-- Fila de Indicadores Globales (KPIs) -->
   <Row ss:Height="18">
    <Cell ss:StyleID="KpiLabel"><Data ss:Type="String">COLABORADORES EVALUADOS</Data></Cell>
    <Cell ss:StyleID="KpiLabel"><Data ss:Type="String">CALIFICACIÓN PROMEDIO</Data></Cell>
    <Cell ss:StyleID="KpiLabel"><Data ss:Type="String">ÍNDICE GLOBAL DE CLIMA</Data></Cell>
    <Cell ss:StyleID="KpiLabel"><Data ss:Type="String">ESTADO SEMÁFORO</Data></Cell>
    <Cell ss:StyleID="KpiLabel"><Data ss:Type="String">REACTIVOS OFICIALES</Data></Cell>
    <Cell ss:StyleID="KpiLabel"><Data ss:Type="String">DIMENSIONES CLAVE</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiLabel"><Data ss:Type="String">UMBRAL DE CONFIDENCIALIDAD</Data></Cell>
   </Row>
   <Row ss:Height="30">
    <Cell ss:StyleID="KpiValue"><Data ss:Type="Number">${stats.totalEmployees}</Data></Cell>
    <Cell ss:StyleID="KpiValue"><Data ss:Type="String">${stats.overallScore.toFixed(2)} / 5.00</Data></Cell>
    <Cell ss:StyleID="KpiValue"><Data ss:Type="String">${stats.overallPercentage}%</Data></Cell>
    <Cell ss:StyleID="${stats.overallStatus === 'fortalecimiento' ? 'BadgeGreen' : stats.overallStatus === 'aceptable' ? 'BadgeYellow' : 'BadgeRed'}">
     <Data ss:Type="String">${overallLight.label.toUpperCase()}</Data>
    </Cell>
    <Cell ss:StyleID="KpiValue"><Data ss:Type="String">49 ítems</Data></Cell>
    <Cell ss:StyleID="KpiValue"><Data ss:Type="String">12 dimensiones</Data></Cell>
    <Cell ss:MergeAcross="1" ss:StyleID="KpiValue"><Data ss:Type="String">N ≥ 5 (Anónimo Certificado)</Data></Cell>
   </Row>
   <Row ss:Height="14"><Cell ss:MergeAcross="7"/></Row>

   <!-- Título de Sección -->
   <Row ss:Height="22">
    <Cell ss:MergeAcross="7" ss:StyleID="SectionTitle">
     <Data ss:Type="String"> TABLA CONSOLIDADA: LAS 12 DIMENSIONES DE CLIMA LABORAL</Data>
    </Cell>
   </Row>

   <!-- Encabezados de Tabla -->
   <Row ss:Height="24">
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">#</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Dimensión Organizacional</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Área de Enfoque</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Puntaje (1-5)</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Satisfacción %</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Estado Semáforo</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Desv. Estándar</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Representación Gráfica (Barra)</Data></Cell>
   </Row>

   <!-- Filas de Dimensiones -->
   ${stats.dimensionScores.map((dim, idx) => {
     const dimMeta = DIMENSIONES_OFICIALES.find(d => d.name === dim.dimension);
     const light = getTrafficLightLabel(dim.status);
     const badgeStyle = dim.status === 'fortalecimiento' ? 'BadgeGreen' : dim.status === 'aceptable' ? 'BadgeYellow' : 'BadgeRed';
     const barLength = Math.round(dim.percentage / 5); // 20 chars max
     const barAscii = '█'.repeat(barLength) + '░'.repeat(Math.max(0, 20 - barLength));

     return `
   <Row ss:Height="20">
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="Number">${idx + 1}</Data></Cell>
    <Cell ss:StyleID="DataRowBold"><Data ss:Type="String">${escapeXml(dim.dimension)}</Data></Cell>
    <Cell ss:StyleID="DataRow"><Data ss:Type="String">${escapeXml(dimMeta?.focusArea || 'General')}</Data></Cell>
    <Cell ss:StyleID="DataRowNumber"><Data ss:Type="Number">${dim.score.toFixed(2)}</Data></Cell>
    <Cell ss:StyleID="DataRowPercent"><Data ss:Type="Number">${(dim.percentage / 100).toFixed(3)}</Data></Cell>
    <Cell ss:StyleID="${badgeStyle}"><Data ss:Type="String">${light.emoji} ${light.label}</Data></Cell>
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="String">±${dim.standardDeviation.toFixed(2)}</Data></Cell>
    <Cell ss:StyleID="DataRow"><Data ss:Type="String">${barAscii} (${dim.percentage}%)</Data></Cell>
   </Row>`;
   }).join('')}

   <Row ss:Height="14"><Cell ss:MergeAcross="7"/></Row>

   <!-- Fila Promedio Global / Resumen -->
   <Row ss:Height="22">
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="String">Σ</Data></Cell>
    <Cell ss:StyleID="DataRowBold"><Data ss:Type="String">ÍNDICE GLOBAL DE CLIMA LABORAL</Data></Cell>
    <Cell ss:StyleID="DataRow"><Data ss:Type="String">Toda la Organización</Data></Cell>
    <Cell ss:StyleID="DataRowNumber"><Data ss:Type="Number">${stats.overallScore.toFixed(2)}</Data></Cell>
    <Cell ss:StyleID="DataRowPercent"><Data ss:Type="Number">${(stats.overallPercentage / 100).toFixed(3)}</Data></Cell>
    <Cell ss:StyleID="${stats.overallStatus === 'fortalecimiento' ? 'BadgeGreen' : stats.overallStatus === 'aceptable' ? 'BadgeYellow' : 'BadgeRed'}">
     <Data ss:Type="String">${overallLight.emoji} ${overallLight.label}</Data>
    </Cell>
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="String">—</Data></Cell>
    <Cell ss:StyleID="DataRowBold"><Data ss:Type="String">${'█'.repeat(Math.round(stats.overallPercentage / 5)) + '░'.repeat(Math.max(0, 20 - Math.round(stats.overallPercentage / 5)))} (${stats.overallPercentage}%)</Data></Cell>
   </Row>

   <Row ss:Height="20"><Cell ss:MergeAcross="7"/></Row>

   <!-- Top Fortalezas y Oportunidades -->
   <Row ss:Height="22">
    <Cell ss:MergeAcross="3" ss:StyleID="SectionTitle"><Data ss:Type="String"> TOP 5 FORTALEZAS ORGANIZACIONALES (MAYOR PUNTAJE)</Data></Cell>
    <Cell ss:MergeAcross="3" ss:StyleID="SectionTitle"><Data ss:Type="String"> TOP 5 OPORTUNIDADES CRÍTICAS DE MEJORA</Data></Cell>
   </Row>
   <Row ss:Height="22">
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Ítem</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Dimensión</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Puntaje</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">% Satisf.</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Ítem</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Dimensión</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Puntaje</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">% Satisf.</Data></Cell>
   </Row>
   ${[0, 1, 2, 3, 4].map(i => {
     const st = stats.strengths[i];
     const cr = stats.criticalAreas[i];
     return `
   <Row ss:Height="20">
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="String">#${st?.id || '-'}</Data></Cell>
    <Cell ss:StyleID="DataRow"><Data ss:Type="String">${escapeXml(st?.dimension || '-')}</Data></Cell>
    <Cell ss:StyleID="DataRowNumber"><Data ss:Type="Number">${st?.score.toFixed(2) || 0}</Data></Cell>
    <Cell ss:StyleID="BadgeGreen"><Data ss:Type="String">${st?.percentage || 0}%</Data></Cell>

    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="String">#${cr?.id || '-'}</Data></Cell>
    <Cell ss:StyleID="DataRow"><Data ss:Type="String">${escapeXml(cr?.dimension || '-')}</Data></Cell>
    <Cell ss:StyleID="DataRowNumber"><Data ss:Type="Number">${cr?.score.toFixed(2) || 0}</Data></Cell>
    <Cell ss:StyleID="BadgeRed"><Data ss:Type="String">${cr?.percentage || 0}%</Data></Cell>
   </Row>`;
   }).join('')}
  </Table>
 </Worksheet>

 <!-- ========================================================= -->
 <!-- HOJA 2: COMPARATIVA DEPARTAMENTAL (UMBRAL N>=5) -->
 <!-- ========================================================= -->
 <Worksheet ss:Name="Desglose Departamental">
  <Table ss:DefaultRowHeight="20" x:FullColumns="1" x:FullRows="1">
   <Column ss:Width="200"/>
   <Column ss:Width="90"/>
   <Column ss:Width="130"/>
   <Column ss:Width="90"/>
   <Column ss:Width="110"/>
   <Column ss:Width="180"/>

   <Row ss:Height="26">
    <Cell ss:MergeAcross="5" ss:StyleID="HeaderBrand">
     <Data ss:Type="String">  COMPARATIVA INTERDEPARTAMENTAL DE CLIMA LABORAL</Data>
    </Cell>
   </Row>
   <Row ss:Height="18">
    <Cell ss:MergeAcross="5" ss:StyleID="SubHeaderBrand">
     <Data ss:Type="String">  Se aplica regla estricta de confidencialidad: grupos menores a 5 respuestas aparecen protegidos.</Data>
    </Cell>
   </Row>
   <Row ss:Height="12"><Cell ss:MergeAcross="5"/></Row>

   <Row ss:Height="24">
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Departamento o Proceso</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Respuestas</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Umbral Confidencialidad</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Puntaje Global</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Estado Semáforo</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Estatus</Data></Cell>
   </Row>

   ${stats.departmentMetrics.map(dm => {
     const light = dm.meetsAnonymityThreshold ? getTrafficLightLabel(getTrafficLight(dm.overallScore)) : null;
     const badgeStyle = !dm.meetsAnonymityThreshold ? 'BadgeYellow' : dm.overallScore >= 4 ? 'BadgeGreen' : dm.overallScore >= 3 ? 'BadgeYellow' : 'BadgeRed';

     return `
   <Row ss:Height="20">
    <Cell ss:StyleID="DataRowBold"><Data ss:Type="String">${escapeXml(dm.department)}</Data></Cell>
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="Number">${dm.totalResponses}</Data></Cell>
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="String">${dm.meetsAnonymityThreshold ? 'Cumple (≥ 5)' : 'Protegido (&lt; 5)'}</Data></Cell>
    <Cell ss:StyleID="${dm.meetsAnonymityThreshold ? 'DataRowNumber' : 'DataRowCenter'}">
     <Data ss:Type="${dm.meetsAnonymityThreshold ? 'Number' : 'String'}">${dm.meetsAnonymityThreshold ? dm.overallScore.toFixed(2) : '—'}</Data>
    </Cell>
    <Cell ss:StyleID="${badgeStyle}"><Data ss:Type="String">${light ? `${light.emoji} ${light.label}` : 'Protegido'}</Data></Cell>
    <Cell ss:StyleID="DataRow"><Data ss:Type="String">${dm.meetsAnonymityThreshold ? 'Segmentación Pública' : 'Consolidado únicamente en muestra global'}</Data></Cell>
   </Row>`;
   }).join('')}
  </Table>
 </Worksheet>

 <!-- ========================================================= -->
 <!-- HOJA 3: DETALLE DE LOS 49 ÍTEMS -->
 <!-- ========================================================= -->
 <Worksheet ss:Name="Detalle 49 Reactivos">
  <Table ss:DefaultRowHeight="20" x:FullColumns="1" x:FullRows="1">
   <Column ss:Width="40"/>
   <Column ss:Width="200"/>
   <Column ss:Width="360"/>
   <Column ss:Width="80"/>
   <Column ss:Width="80"/>
   <Column ss:Width="110"/>
   <Column ss:Width="140"/>

   <Row ss:Height="26">
    <Cell ss:MergeAcross="6" ss:StyleID="HeaderBrand">
     <Data ss:Type="String">  EVALUACIÓN DETALLADA ÍTEM POR ÍTEM (REACTIVOS 1 AL 49)</Data>
    </Cell>
   </Row>
   <Row ss:Height="12"><Cell ss:MergeAcross="6"/></Row>

   <Row ss:Height="24">
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Ítem</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Dimensión</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Enunciado / Pregunta</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Promedio</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Satisfacción %</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Estado Semáforo</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Escala Psicométrica</Data></Cell>
   </Row>

   ${stats.itemScores.map(it => {
     const originalItem = ITEMS_OFICIALES.find(i => i.id === it.id);
     const light = getTrafficLightLabel(it.status);
     const badgeStyle = it.status === 'fortalecimiento' ? 'BadgeGreen' : it.status === 'aceptable' ? 'BadgeYellow' : 'BadgeRed';

     return `
   <Row ss:Height="24">
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="Number">${it.id}</Data></Cell>
    <Cell ss:StyleID="DataRowBold"><Data ss:Type="String">${escapeXml(it.dimension)}</Data></Cell>
    <Cell ss:StyleID="DataRow"><Data ss:Type="String">${escapeXml(it.item)}</Data></Cell>
    <Cell ss:StyleID="DataRowNumber"><Data ss:Type="Number">${it.score.toFixed(2)}</Data></Cell>
    <Cell ss:StyleID="DataRowPercent"><Data ss:Type="Number">${(it.percentage / 100).toFixed(3)}</Data></Cell>
    <Cell ss:StyleID="${badgeStyle}"><Data ss:Type="String">${light.emoji} ${light.label}</Data></Cell>
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="String">${originalItem?.scaleType === 'frecuencia' ? 'Frecuencia (1-5)' : 'Acuerdo (1-5)'}</Data></Cell>
   </Row>`;
   }).join('')}
  </Table>
 </Worksheet>

 <!-- ========================================================= -->
 <!-- HOJA 4: PLAN DE MEJORA Y GANTT -->
 <!-- ========================================================= -->
 <Worksheet ss:Name="Plan de Mejora y Gantt">
  <Table ss:DefaultRowHeight="20" x:FullColumns="1" x:FullRows="1">
   <Column ss:Width="160"/>
   <Column ss:Width="70"/>
   <Column ss:Width="60"/>
   <Column ss:Width="260"/>
   <Column ss:Width="200"/>
   <Column ss:Width="150"/>
   <Column ss:Width="80"/>
   <Column ss:Width="80"/>
   <Column ss:Width="70"/>
   <Column ss:Width="120"/>

   <Row ss:Height="26">
    <Cell ss:MergeAcross="9" ss:StyleID="HeaderBrand">
     <Data ss:Type="String">  MATRIZ DE PLAN DE MEJORA DE AMBIENTE LABORAL Y CRONOGRAMA</Data>
    </Cell>
   </Row>
   <Row ss:Height="12"><Cell ss:MergeAcross="9"/></Row>

   <Row ss:Height="24">
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Dimensión</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Ítem</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Prioridad</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Actividades Plan de Acción</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Objetivo</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Responsables</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Inicio</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Fin</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">% Avance</Data></Cell>
    <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Indicador KPI</Data></Cell>
   </Row>

   ${PLANES_ACCION_INICIALES.map(p => {
     return `
   <Row ss:Height="22">
    <Cell ss:StyleID="DataRowBold"><Data ss:Type="String">${escapeXml(p.dimension)}</Data></Cell>
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="String">${p.itemId ? `Ítem ${p.itemId}` : 'General'}</Data></Cell>
    <Cell ss:StyleID="${p.priority === 'Alta' ? 'BadgeRed' : p.priority === 'Media' ? 'BadgeYellow' : 'BadgeGreen'}">
     <Data ss:Type="String">${escapeXml(p.priority)}</Data>
    </Cell>
    <Cell ss:StyleID="DataRow"><Data ss:Type="String">${escapeXml(p.activity)}</Data></Cell>
    <Cell ss:StyleID="DataRow"><Data ss:Type="String">${escapeXml(p.objective)}</Data></Cell>
    <Cell ss:StyleID="DataRow"><Data ss:Type="String">${escapeXml(p.responsible)}</Data></Cell>
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="String">${escapeXml(p.startDate)}</Data></Cell>
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="String">${escapeXml(p.endDate)}</Data></Cell>
    <Cell ss:StyleID="DataRowCenter"><Data ss:Type="String">${p.progress}%</Data></Cell>
    <Cell ss:StyleID="DataRow"><Data ss:Type="String">${escapeXml(p.kpi)}</Data></Cell>
   </Row>`;
   }).join('')}
  </Table>
 </Worksheet>
</Workbook>`;
}

function escapeXml(unsafe: string): string {
  if (!unsafe) return '';
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
