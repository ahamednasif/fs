import {Component} from 'react'

export default class ErrorBoundary extends Component {
  state={failed:false}

  static getDerivedStateFromError(){
    return {failed:true}
  }

  render(){
    if(!this.state.failed)return this.props.children
    return <main className="wrap block">
      <h1>Something went wrong</h1>
      <p>Please refresh the page and try again.</p>
      <button className="pill" onClick={()=>window.location.reload()}>Refresh page</button>
    </main>
  }
}
