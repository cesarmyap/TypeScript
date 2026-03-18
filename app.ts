import { InventoryService } from '@services/InventoryService';
import { DiagnosisService } from '@services/DiagnosisService';
import { ReportingService } from '@services/ReportingService';
import { Customer, Vehicle } from '@models/Customer';
import { SymptomCategory } from '@models/Diagnosis';
import { Resolution } from '@models/RepairOrder';

class MachineShopApp {
    private inventoryService: InventoryService;
    private diagnosisService: DiagnosisService;
    private reportingService: ReportingService;
    private customers: Map<string, Customer> = new Map();

    constructor() {
        this.inventoryService = new InventoryService();
        this.diagnosisService = new DiagnosisService();
        this.reportingService = new ReportingService(
            this.inventoryService,
            this.diagnosisService
        );
        this.initializeSampleData();
        this.render();
    }

    private initializeSampleData(): void {
        // Sample customer
        const customer: Customer = {
            id: 'C1',
            firstName: 'John',
            lastName: 'Doe',
            phone: '555-0123',
            email: 'john.doe@email.com',
            address: '123 Main St',
            memberSince: new Date('2023-01-15'),
            vehicles: [{
                id: 'V1',
                make: 'Toyota',
                model: 'Camry',
                year: 2020,
                vin: '1HGCM82633A123456',
                licensePlate: 'ABC-1234',
                mileage: 45000
            }]
        };

        this.customers.set(customer.id, customer);

        // Create a diagnosis
        const diagnosis = this.diagnosisService.createDiagnosis(
            'V1',
            ['Engine making noise', 'Check engine light on']
        );

        this.diagnosisService.addSymptom(diagnosis.id, {
            description: 'Knocking sound from engine',
            category: SymptomCategory.NOISE,
            observedBy: 'customer'
        });

        // Create repair order
        const repairOrder = this.diagnosisService.createRepairOrder(
            diagnosis.id,
            customer,
            customer.vehicles[0]
        );

        // Use some parts
        this.inventoryService.useParts('1', 2, repairOrder.id); // Brake pads
        this.inventoryService.useParts('2', 1, repairOrder.id); // Oil filter

        // Complete the repair
        const resolution: Resolution = {
            description: 'Replaced brake pads and performed oil change',
            actionsTaken: [
                'Inspected braking system',
                'Replaced front brake pads',
                'Changed engine oil and filter',
                'Tested vehicle'
            ],
            partsReplaced: ['1', '2'],
            recommendations: [
                'Rotate tires in 5,000 miles',
                'Check transmission fluid next service'
            ],
            completedBy: 'Mike Technician',
            completionDate: new Date(),
            warrantyPeriod: 90
        };

        this.diagnosisService.completeRepair(repairOrder.id, resolution);
    }

    private render(): void {
        document.addEventListener('DOMContentLoaded', () => {
            this.renderDashboard();
            this.setupEventListeners();
        });
    }

    private renderDashboard(): void {
        const app = document.getElementById('app');
        if (!app) return;

        const stats = this.reportingService.getDashboardStats();
        const parts = this.inventoryService.getAllParts();
        const activeRepairs = this.diagnosisService.getActiveRepairs();

        app.innerHTML = `
            <div class="dashboard">
                <header>
                    <h1>🔧 MachineShop Monitoring System</h1>
                    <p>Real-time spare parts and repair tracking</p>
                </header>

                <div class="stats-grid">
                    <div class="stat-card">
                        <h3>Active Repairs</h3>
                        <div class="stat-value">${stats.totalActiveRepairs}</div>
                    </div>
                    <div class="stat-card warning">
                        <h3>Low Stock Items</h3>
                        <div class="stat-value">${stats.lowStockParts}</div>
                    </div>
                    <div class="stat-card success">
                        <h3>Today's Revenue</h3>
                        <div class="stat-value">$${stats.todayRevenue.toFixed(2)}</div>
                    </div>
                    <div class="stat-card">
                        <h3>Parts in Inventory</h3>
                        <div class="stat-value">${parts.length}</div>
                    </div>
                </div>

                <div class="main-content">
                    <div class="left-panel">
                        <section class="inventory-section">
                            <h2>📦 Current Inventory</h2>
                            <div class="parts-grid">
                                ${parts.map(part => `
                                    <div class="part-card ${part.quantityInStock <= part.reorderLevel ? 'low-stock' : ''}">
                                        <h4>${part.name}</h4>
                                        <p class="part-number">${part.partNumber}</p>
                                        <p class="manufacturer">${part.manufacturer}</p>
                                        <div class="stock-info">
                                            <span>Stock: ${part.quantityInStock}</span>
                                            <span class="price">$${part.price}</span>
                                        </div>
                                        <p class="location">📍 ${part.location}</p>
                                    </div>
                                `).join('')}
                            </div>
                        </section>

                        <section class="usage-section">
                            <h2>📊 Top Parts Used</h2>
                            <table class="usage-table">
                                <thead>
                                    <tr>
                                        <th>Part Name</th>
                                        <th>Quantity Used</th>
                                        <th>Revenue</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${stats.partsUsage.map(usage => `
                                        <tr>
                                            <td>${usage.partName}</td>
                                            <td>${usage.quantityUsed}</td>
                                            <td>$${usage.revenue.toFixed(2)}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </section>
                    </div>

                    <div class="right-panel">
                        <section class="activity-section">
                            <h2>🔄 Recent Activity</h2>
                            <ul class="activity-list">
                                ${stats.recentActivity.map(activity => `
                                    <li>${activity}</li>
                                `).join('')}
                            </ul>
                        </section>

                        <section class="diagnosis-section">
                            <h2>🔍 Active Repairs</h2>
                            ${activeRepairs.length > 0 ? activeRepairs.map(repair => `
                                <div class="repair-card">
                                    <h4>${repair.customer.firstName} ${repair.customer.lastName}'s ${repair.vehicle.make} ${repair.vehicle.model}</h4>
                                    <p class="status ${repair.status.toLowerCase()}">${repair.status}</p>
                                    <p class="issue">⚠️ ${repair.diagnosis.reportedIssues.join(', ')}</p>
                                    <p class="severity ${repair.diagnosis.severity.toLowerCase()}">${repair.diagnosis.severity}</p>
                                </div>
                            `).join('') : '<p>No active repairs</p>'}
                        </section>

                        <section class="action-section">
                            <h2>⚡ Quick Actions</h2>
                            <button id="newRepairBtn" class="action-btn">New Repair Order</button>
                            <button id="addPartBtn" class="action-btn">Add Spare Part</button>
                            <button id="checkStockBtn" class="action-btn">Check Low Stock</button>
                        </section>
                    </div>
                </div>
            </div>
        `;
    }

    private setupEventListeners(): void {
        const newRepairBtn = document.getElementById('newRepairBtn');
        const addPartBtn = document.getElementById('addPartBtn');
        const checkStockBtn = document.getElementById('checkStockBtn');

        newRepairBtn?.addEventListener('click', () => this.showNewRepairForm());
        addPartBtn?.addEventListener('click', () => this.showAddPartForm());
        checkStockBtn?.addEventListener('click', () => this.showLowStockReport());
    }

    private showNewRepairForm(): void {
        alert('New Repair Order Form - In production, this would open a modal form');
        // In a real app, this would open a form to create a new repair order
    }

    private showAddPartForm(): void {
        alert('Add Spare Part Form - In production, this would open a modal form');
        // In a real app, this would open a form to add a new part
    }

    private showLowStockReport(): void {
        const lowStockParts = this.inventoryService.getLowStockParts();
        const message = lowStockParts.map(p =>
            `• ${p.name}: ${p.quantityInStock} left (Reorder at ${p.reorderLevel})`
        ).join('\n');

        alert(`Low Stock Items:\n${message || 'No low stock items'}`);
    }
}

// Initialize the app
new MachineShopApp();