(async () => {
    // Función de cortesía: Detiene el script unos segundos para no saturar el servidor
    // y evitar que nos bloqueen la IP por hacer demasiadas peticiones por segundo.
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    // MÓDULO 1: Extractor Modificado
    // Ahora recibe un "contexto" (document o un DOM virtual) en lugar de buscar globalmente.
    const extractFromDOM = (domContext) => {
        const items = domContext.querySelectorAll('.lista-item');
        const results = [];

        items.forEach(item => {
            const row = {};
            
            const imgNode = item.querySelector('.pic img');
            row.thumbnail = imgNode ? imgNode.src : '';

            const pdfNode = item.querySelector('a[href$=".pdf"]');
            row.pdf = pdfNode ? pdfNode.href : '';

            const divsDato = item.querySelectorAll('.dato');
            divsDato.forEach(div => {
                const text = div.textContent.trim().replace(/\s+/g, ' ');

                if (div.querySelector('.dato2')) {
                    row.periodico = div.querySelector('strong')?.textContent.trim() || '';
                    row.subtitulo = div.querySelector('.dato2')?.textContent.trim() || '';
                } else if (text.includes('Editor:')) {
                    row.editor = text.replace('Editor:', '').trim();
                } else if (text.includes('Año:') || text.includes('Número:')) {
                    const matchAnio = text.match(/Año:\s*(\d+)/);
                    const matchNum = text.match(/Número:\s*(\d+)/);
                    row.anio = matchAnio ? matchAnio[1] : '';
                    row.numero = matchNum ? matchNum[1] : '';
                } else if (text.includes('Fecha:')) {
                    row.fecha = text.replace('Fecha:', '').trim();
                } else if (text.includes('Nro de páginas:')) {
                    row.paginas = text.replace('Nro de páginas:', '').trim();
                }
            });

            const clean = (str) => `"${(str || '').replace(/"/g, '""')}"`;

            results.push([
                clean(row.periodico),
                clean(row.subtitulo),
                clean(row.editor),
                row.anio || '',
                row.numero || '',
                clean(row.fecha),
                row.paginas || '',
                clean(row.pdf),
                clean(row.thumbnail)
            ]);
        });

        return results;
    };

    // MÓDULO 2: Exportador Universal a CSV
    const downloadCSV = (dataMatrix, filename) => {
        const csvContent = dataMatrix.map(row => row.join(",")).join("\n");
        const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    // ORQUESTADOR CENTRAL
    console.log("Iniciando extracción masiva...");
    
    // Inicializamos con las cabeceras
    let allData = [['Periodico', 'Subtitulo', 'Editor', 'Anio', 'Numero', 'Fecha', 'Paginas', 'PDF_URL', 'Thumbnail_URL']];
    
    // 1. Extraemos la página actual (donde pegaste el script)
    let currentPageData = extractFromDOM(document);
    allData.push(...currentPageData);
    console.log(`Página 1 extraída: ${currentPageData.length} registros.`);

    // 2. Buscamos el enlace a la página siguiente en el DOM actual
    let nextButton = document.querySelector('.pager-next a');
    let nextUrl = nextButton ? nextButton.href : null;
    let pageCounter = 2;

    // 3. Bucle de peticiones asíncronas
    while (nextUrl) {
        console.log(`Descargando datos de la página ${pageCounter}... (${nextUrl})`);
        
        try {
            // Pausa estratégica de 1.5 segundos
            await sleep(1500); 

            const response = await fetch(nextUrl);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            
            const htmlText = await response.text();
            
            // Convertimos el texto HTML plano en un objeto DOM navegable
            const parser = new DOMParser();
            const virtualDOM = parser.parseFromString(htmlText, 'text/html');

            // Extraemos usando la misma lógica, pero apuntando al DOM virtual
            const newData = extractFromDOM(virtualDOM);
            allData.push(...newData);
            console.log(`Página ${pageCounter} extraída: ${newData.length} registros.`);

            // Evaluamos si el DOM virtual tiene un botón de "siguiente"
            const virtualNextButton = virtualDOM.querySelector('.pager-next a');
            nextUrl = virtualNextButton ? virtualNextButton.href : null;
            pageCounter++;

        } catch (error) {
            console.error("Error al obtener la siguiente página:", error);
            console.warn("Deteniendo la extracción. Exportando los datos obtenidos hasta el momento...");
            break; // Rompemos el bucle en caso de error para no perder lo recolectado
        }
    }

    // EJECUCIÓN FINAL
    if(allData.length > 1) {
        downloadCSV(allData, 'hemeroteca_completa.csv');
        console.log(`¡Extracción total completada! ${allData.length - 1} registros tabulados y listos para procesos estadísticos.`);
    } else {
        console.warn("No se extrajo ningún dato.");
    }

})();