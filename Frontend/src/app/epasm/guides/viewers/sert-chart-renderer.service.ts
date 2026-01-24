import { Injectable } from '@angular/core';
import { SertGroupNames } from 'src/app/models/types/sert.type';

export interface ChartBox {
    x: number;
    y: number;
    width: number;
    height: number;
    text: string;
    subtitle?: string;
    color: string;
}

export interface ChartGroup {
    name: string;
    boxes: ChartBox[];
    x: number;
    width: number;
    headerY: number;
}

export interface ChartConfig {
    BOX_WIDTH: number;
    BOX_HEIGHT: number;
    BOX_MARGIN: number;
    BOX_PADDING: number;
    LINE_COLOR: string;
    LINE_WIDTH: number;
    GROUP_PADDING: number;
    FONT_SIZE: number;
    LINE_SPACING: number;
}

@Injectable({
    providedIn: 'root',
})
export class SertChartRendererService {
    private readonly DEFAULT_CONFIG: ChartConfig = {
        BOX_WIDTH: 140,
        BOX_HEIGHT: 80,
        BOX_MARGIN: 15,
        BOX_PADDING: 5,
        LINE_COLOR: '#333333',
        LINE_WIDTH: 1,
        GROUP_PADDING: 40,
        FONT_SIZE: 11,
        LINE_SPACING: 1.4,
    };

    calculateChartLayout(
        canvasWidth: number,
        sertData: any,
        config: Partial<ChartConfig> = {},
        getSertRoleName: (user: any) => string,
        getDisplayName: (userId: number | null) => string
    ): { chartBoxes: ChartBox[]; chartGroups: ChartGroup[]; canvasHeight: number } {
        // Merge provided config with defaults
        const chartConfig = { ...this.DEFAULT_CONFIG, ...config };

        const chartBoxes: ChartBox[] = [];
        const chartGroups: ChartGroup[] = [];

        let yOffset = chartConfig.BOX_MARGIN;

        // Create Incident Commander box at the top (centered)
        if (sertData.independentUsers.length > 0) {
            const icUser = sertData.independentUsers[0];
            const icBox: ChartBox = {
                // Center the IC box
                x: canvasWidth / 2 - chartConfig.BOX_WIDTH / 2,
                y: yOffset,
                width: chartConfig.BOX_WIDTH,
                height: chartConfig.BOX_HEIGHT,
                text: getSertRoleName(icUser),
                subtitle: getDisplayName(icUser.userId),
                color: '#FFFFFF', // White background
            };

            chartBoxes.push(icBox);
            yOffset = icBox.y + icBox.height + chartConfig.BOX_MARGIN * 1.5; // Reduced space for connecting lines
        }

        // Get actual group count (might be fewer than 5 groups)
        const groupCount = sertData.groups.length;

        // Calculate available width for groups - leave room for margins
        const availableWidth = canvasWidth * 0.85;

        // Determine group width - make it wider than the box to provide extra space for vertical lines
        const groupWidth = Math.min(chartConfig.BOX_WIDTH * 2.2, availableWidth / groupCount);

        // Calculate total width of all groups
        const totalGroupWidth = groupWidth * groupCount;

        // Center the groups within the canvas
        const startX = (canvasWidth - totalGroupWidth) / 2;

        // Create groups and boxes
        sertData.groups.forEach((group: any, groupIndex: number) => {
            // Position each group to evenly distribute across available space with good margins
            const groupX = startX + groupIndex * groupWidth;
            const groupName = this.getGroupNameFormatted(group.name);

            // Calculate box position - ensure all boxes align vertically
            const boxX = groupX + (groupWidth - chartConfig.BOX_WIDTH) / 2; // Center box within group area
            const boxY = yOffset + chartConfig.FONT_SIZE + chartConfig.BOX_MARGIN;

            // Move group name closer to the first box (right above it)
            const groupHeaderY = boxY - chartConfig.BOX_MARGIN / 2;

            const chartGroup: ChartGroup = {
                name: groupName,
                boxes: [],
                x: groupX,
                width: groupWidth,
                headerY: groupHeaderY,
            };

            let currentBoxY = boxY;

            // Create boxes for each user in the group
            group.teams.forEach((team: any) => {
                team.users.forEach((user: any) => {
                    const box: ChartBox = {
                        x: boxX,
                        y: currentBoxY,
                        width: chartConfig.BOX_WIDTH,
                        height: chartConfig.BOX_HEIGHT,
                        text: getSertRoleName(user),
                        subtitle: getDisplayName(user.userId),
                        color: '#FFFFFF', // White background
                    };

                    chartBoxes.push(box);
                    chartGroup.boxes.push(box);
                    currentBoxY += chartConfig.BOX_HEIGHT + chartConfig.BOX_MARGIN;
                });
            });

            chartGroups.push(chartGroup);
        });

        // Calculate required canvas height
        let maxHeight = 0;
        chartGroups.forEach(group => {
            if (group.boxes.length > 0) {
                const lastBox = group.boxes[group.boxes.length - 1];
                const groupBottom = lastBox.y + lastBox.height + chartConfig.BOX_MARGIN;
                maxHeight = Math.max(maxHeight, groupBottom);
            }
        });

        const canvasHeight = maxHeight + chartConfig.BOX_MARGIN;

        return { chartBoxes, chartGroups, canvasHeight };
    }

    renderToCanvas(
        ctx: CanvasRenderingContext2D,
        chartBoxes: ChartBox[],
        chartGroups: ChartGroup[],
        canvasWidth: number,
        canvasHeight: number,
        config: Partial<ChartConfig> = {}
    ): void {
        // Merge provided config with defaults
        const chartConfig = { ...this.DEFAULT_CONFIG, ...config };

        // Clear canvas
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);

        // Draw connecting lines first (so they appear behind boxes)
        this.drawConnectingLines(ctx, chartBoxes, chartGroups, canvasWidth, chartConfig);

        // Draw group headers
        this.drawGroupHeaders(ctx, chartGroups, chartConfig);

        // Draw all boxes
        chartBoxes.forEach(box => {
            this.drawBox(ctx, box, chartConfig);
        });
    }

    private drawBox(ctx: CanvasRenderingContext2D, box: ChartBox, config: ChartConfig): void {
        // Draw box background with rounded corners (no fill color)
        ctx.fillStyle = '#FFFFFF'; // White background
        ctx.strokeStyle = '#9CA3AF'; // gray-400
        ctx.lineWidth = 1;

        // Draw rounded rectangle manually for better browser compatibility
        const radius = 5;
        ctx.beginPath();
        ctx.moveTo(box.x + radius, box.y);
        ctx.lineTo(box.x + box.width - radius, box.y);
        ctx.arcTo(box.x + box.width, box.y, box.x + box.width, box.y + radius, radius);
        ctx.lineTo(box.x + box.width, box.y + box.height - radius);
        ctx.arcTo(box.x + box.width, box.y + box.height, box.x + box.width - radius, box.y + box.height, radius);
        ctx.lineTo(box.x + radius, box.y + box.height);
        ctx.arcTo(box.x, box.y + box.height, box.x, box.y + box.height - radius, radius);
        ctx.lineTo(box.x, box.y + radius);
        ctx.arcTo(box.x, box.y, box.x + radius, box.y, radius);
        ctx.closePath();

        ctx.fill();
        ctx.stroke();

        // Draw role name (main text) with word wrapping - left-aligned (regular, not bold)
        ctx.fillStyle = '#111827'; // gray-900
        ctx.font = `${config.FONT_SIZE}px Arial`; // Regular, not bold
        ctx.textAlign = 'left';

        // Text wrapping for role name with increased line spacing
        const maxWidth = box.width - config.BOX_PADDING * 2;
        this.wrapText(
            ctx,
            box.text,
            box.x + config.BOX_PADDING,
            box.y + config.BOX_PADDING + config.FONT_SIZE,
            maxWidth,
            config.FONT_SIZE * config.LINE_SPACING // Increased line spacing
        );

        // Draw divider line
        ctx.strokeStyle = '#E5E7EB'; // gray-200
        ctx.beginPath();
        ctx.moveTo(box.x, box.y + config.BOX_HEIGHT / 2);
        ctx.lineTo(box.x + box.width, box.y + config.BOX_HEIGHT / 2);
        ctx.stroke();

        // Draw person name (subtitle) with word wrapping - left-aligned
        if (box.subtitle) {
            ctx.fillStyle = box.subtitle === 'TBD' ? '#9CA3AF' : '#111827'; // gray-400 or gray-900
            ctx.font = `${config.FONT_SIZE}px Arial`;

            this.wrapText(
                ctx,
                box.subtitle,
                box.x + config.BOX_PADDING,
                box.y + config.BOX_HEIGHT / 2 + config.BOX_PADDING + config.FONT_SIZE,
                maxWidth,
                config.FONT_SIZE * config.LINE_SPACING // Increased line spacing
            );
        }
    }

    // Helper function to wrap text in canvas
    private wrapText(context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number): void {
        const words = text.split(' ');
        let line = '';
        let testLine = '';
        let lineCount = 0;

        for (let n = 0; n < words.length; n++) {
            testLine = line + words[n] + ' ';
            const metrics = context.measureText(testLine);
            const testWidth = metrics.width;

            if (testWidth > maxWidth && n > 0) {
                context.fillText(line, x, y + lineCount * lineHeight);
                line = words[n] + ' ';
                lineCount++;
            } else {
                line = testLine;
            }
        }

        context.fillText(line, x, y + lineCount * lineHeight);
    }

    private drawGroupHeaders(ctx: CanvasRenderingContext2D, chartGroups: ChartGroup[], config: ChartConfig): void {
        chartGroups.forEach(group => {
            ctx.fillStyle = '#111827'; // gray-900
            ctx.font = `${config.FONT_SIZE}px Arial`; // Regular font to match role names
            ctx.textAlign = 'left';

            // Wrap group name text if needed - center it within the group column
            const maxWidth = group.width - config.BOX_PADDING * 2;
            this.wrapText(ctx, group.name, group.x + (group.width - config.BOX_WIDTH) / 2, group.headerY, maxWidth, config.FONT_SIZE * 1.2);
        });
    }

    private drawConnectingLines(
        ctx: CanvasRenderingContext2D,
        chartBoxes: ChartBox[],
        chartGroups: ChartGroup[],
        canvasWidth: number,
        config: ChartConfig
    ): void {
        if (chartBoxes.length === 0) return;

        // Find the IC box (first box)
        const icBox = chartBoxes[0];
        if (!icBox) return;

        // Calculate connection point at 10% from the top of the left side of the box
        const connectPointY = (box: ChartBox) => box.y + box.height * 0.1;
        const icLeft = icBox.x;
        const icConnectY = connectPointY(icBox);

        // Create a horizontal connector from the IC that spans all groups
        const topHorizontalY = icConnectY + config.BOX_HEIGHT; // Position below the IC box

        // Find the x-coordinates for the horizontal line
        let minX = Number.MAX_VALUE;
        let maxX = 0;

        chartGroups.forEach((group, groupIndex) => {
            if (group.boxes.length > 0) {
                const firstBox = group.boxes[0];
                const boxLeft = firstBox.x;
                const previousGroupX =
                    groupIndex > 0 ? chartGroups[groupIndex - 1].boxes[0]?.x + config.BOX_WIDTH : boxLeft - group.width / 4; // Use similar spacing for first group
                const verticalConnectorX = (previousGroupX + boxLeft) / 2;

                minX = Math.min(minX, verticalConnectorX);
                maxX = Math.max(maxX, verticalConnectorX);
            }
        });

        // Draw vertical line from IC to the horizontal line
        ctx.strokeStyle = config.LINE_COLOR;
        ctx.lineWidth = config.LINE_WIDTH; // Thin line

        // Start at the center bottom of the IC box
        const icCenterX = icLeft + config.BOX_WIDTH / 2;
        const icBottom = icBox.y + config.BOX_HEIGHT;

        ctx.beginPath();
        ctx.moveTo(icCenterX, icBottom);
        ctx.lineTo(icCenterX, topHorizontalY);
        ctx.stroke();

        // Draw the horizontal connector line across all groups
        ctx.beginPath();
        ctx.moveTo(minX, topHorizontalY);
        ctx.lineTo(maxX, topHorizontalY);
        ctx.stroke();

        // Draw vertical connector line for each group
        if (chartGroups.length > 0) {
            // Connect groups to the horizontal connector line
            chartGroups.forEach((group, groupIndex) => {
                if (group.boxes.length === 0) return;

                // Connect from horizontal line to first box in group
                const firstBox = group.boxes[0];
                const boxConnectY = connectPointY(firstBox);
                const boxLeft = firstBox.x;

                // Position the vertical connector in the middle between columns
                const previousGroupX =
                    groupIndex > 0 ? chartGroups[groupIndex - 1].boxes[0]?.x + config.BOX_WIDTH : boxLeft - group.width / 4; // Use similar spacing for first group
                const verticalConnectorX = (previousGroupX + boxLeft) / 2;

                // Draw vertical line from horizontal connector down to the box level
                ctx.beginPath();
                ctx.moveTo(verticalConnectorX, topHorizontalY);
                ctx.lineTo(verticalConnectorX, boxConnectY);
                ctx.stroke();

                // Draw horizontal connector to the first box
                ctx.beginPath();
                ctx.moveTo(verticalConnectorX, boxConnectY);
                ctx.lineTo(boxLeft, boxConnectY);
                ctx.stroke();

                // Connect boxes within the group with a vertical line on the left side
                if (group.boxes.length > 1) {
                    // Draw vertical connector line for this group
                    const lastBox = group.boxes[group.boxes.length - 1];
                    const lastBoxConnectY = connectPointY(lastBox);

                    ctx.beginPath();
                    ctx.moveTo(verticalConnectorX, boxConnectY);
                    ctx.lineTo(verticalConnectorX, lastBoxConnectY);
                    ctx.stroke();

                    // Connect all boxes to the vertical connector
                    group.boxes.forEach(box => {
                        const boxY = connectPointY(box);

                        ctx.beginPath();
                        ctx.moveTo(verticalConnectorX, boxY);
                        ctx.lineTo(box.x, boxY);
                        ctx.stroke();
                    });
                }
            });
        }
    }

    getGroupNameFormatted(groupName: SertGroupNames): string {
        switch (groupName) {
            case SertGroupNames.Command:
                return 'Command';
            case SertGroupNames.Operations:
                return 'Operations';
            case SertGroupNames.PlanningAndIntelligence:
                return 'Planning & Intelligence';
            case SertGroupNames.Logistics:
                return 'Logistics';
            case SertGroupNames.AdminAndFinance:
                return 'Admin & Finance';
            default:
                return `${groupName}`;
        }
    }

    getGroupColor(groupName: SertGroupNames): string {
        switch (groupName) {
            case SertGroupNames.Command:
                return '#DBEAFE'; // bg-blue-100
            case SertGroupNames.Operations:
                return '#DCFCE7'; // bg-green-100
            case SertGroupNames.PlanningAndIntelligence:
                return '#F3E8FF'; // bg-purple-100
            case SertGroupNames.Logistics:
                return '#FFEDD5'; // bg-orange-100
            case SertGroupNames.AdminAndFinance:
                return '#FEE2E2'; // bg-red-100
            default:
                return '#F3F4F6'; // bg-gray-100
        }
    }
}
