import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, errorMessage: '' };
    }

    static getDerivedStateFromError(error) {
        return {
            hasError: true,
            errorMessage: error?.message || 'Ocurrió un error inesperado.'
        };
    }

    componentDidCatch(error, errorInfo) {
        console.error('ErrorBoundary caught an error:', error, errorInfo);
    }

    handleReload = () => {
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-dvh w-full bg-background-light flex items-center justify-center px-6 pt-safe-6 pb-safe-4">
                    <div className="w-full max-w-sm bg-white rounded-3xl shadow-soft border border-pink-100 p-8 text-center space-y-5">
                        <div className="w-16 h-16 mx-auto rounded-2xl bg-pink-50 text-primary flex items-center justify-center">
                            <span className="material-symbols-outlined !text-[34px]">error_outline</span>
                        </div>
                        <div className="space-y-2">
                            <h1 className="text-lg font-bold text-text-main">Algo salió mal</h1>
                            <p className="text-sm text-text-muted leading-relaxed">
                                Tuvimos un problema al mostrar esta pantalla. Tus datos están a salvo.
                            </p>
                        </div>
                        <button
                            onClick={this.handleReload}
                            className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3.5 px-6 rounded-2xl shadow-md transition-all active:scale-[0.98]"
                        >
                            Recargar aplicación
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
